import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Upload, Camera, CheckCircle, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Skeleton from '../../components/shared/Skeleton';

const STEPS = ['Select Card', 'Card Type', 'Denomination', 'Upload', 'Review'];
const CARD_TYPES = ['Physical Card', 'eCode', 'Receipt'];
const DENOMINATIONS = [10, 25, 50, 100, 150, 200, 500];

export default function SellCard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState(0);
  const [brands, setBrands] = useState([]);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedBrand, setSelectedBrand] = useState(null);
  const [cardType, setCardType] = useState('');
  const [denomination, setDenomination] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [ecode, setEcode] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [currentRate, setCurrentRate] = useState(null);

  useEffect(() => {
    if (user?.kyc_status !== 'VERIFIED') {
      toast.error('Complete KYC verification before trading');
      navigate('/kyc');
      return;
    }
    api.get('/rates').then(({ data }) => {
      setBrands(data.data);
    }).finally(() => setBrandsLoading(false));
  }, []);

  useEffect(() => {
    if (selectedBrand && cardType && denomination) {
      const brand = brands.find((b) => b.id === selectedBrand.id);
      const rate = brand?.rates.find(
        (r) => r.card_type === cardType && r.denomination === denomination
      );
      setCurrentRate(rate || null);
    }
  }, [selectedBrand, cardType, denomination, brands]);

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1,
  });

  const nairaValue = currentRate
    ? currentRate.rate_per_dollar * denomination * quantity
    : 0;

  const handleSubmit = async () => {
    if (!selectedBrand || !cardType || !denomination) return;
    if (!image && !ecode) { toast.error('Please upload card image or enter eCode'); return; }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('card_brand_id', selectedBrand.id);
      formData.append('card_type', cardType);
      formData.append('denomination', denomination);
      formData.append('quantity', quantity);
      if (image) formData.append('card_image', image);
      if (ecode) formData.append('ecode', ecode);

      const { data } = await api.post('/trades/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Trade submitted successfully!');
      navigate(`/trades/${data.data.trade.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit trade');
    } finally {
      setSubmitting(false);
    }
  };

  const canProceed = () => {
    if (step === 0) return !!selectedBrand;
    if (step === 1) return !!cardType;
    if (step === 2) return !!denomination;
    if (step === 3) return !!(image || ecode);
    return true;
  };

  return (
    <div className="flex flex-col min-h-screen bg-app pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button
          onClick={() => step === 0 ? navigate(-1) : setStep(step - 1)}
          className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1">
          <p className="text-xs text-muted">Step {step + 1} of {STEPS.length}</p>
          <h1 className="text-base font-semibold text-white">{STEPS[step]}</h1>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1 bg-white/5">
        <div
          className="h-1 bg-brand transition-all duration-300"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="flex-1 px-5 py-6">
        {/* STEP 0 — Select Card Brand */}
        {step === 0 && (
          <div>
            <p className="text-muted text-sm mb-4">Choose the gift card you want to sell</p>
            {brandsLoading ? (
              <div className="grid grid-cols-3 gap-3">
                {Array(12).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {brands.map((brand) => (
                  <button
                    key={brand.id}
                    onClick={() => setSelectedBrand(brand)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                      selectedBrand?.id === brand.id
                        ? 'border-brand bg-brand/10'
                        : 'border-white/10 bg-surface'
                    }`}
                  >
                    {brand.logo_url ? (
                      <img src={brand.logo_url} alt={brand.name} className="w-10 h-10 object-contain rounded" />
                    ) : (
                      <div className="w-10 h-10 rounded bg-white/10 flex items-center justify-center text-xs font-bold">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span className="text-xs text-center text-white leading-tight">{brand.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 1 — Card Type */}
        {step === 1 && (
          <div>
            <p className="text-muted text-sm mb-4">What type of {selectedBrand?.name} card is this?</p>
            <div className="space-y-3">
              {CARD_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setCardType(type)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${
                    cardType === type ? 'border-brand bg-brand/10' : 'border-white/10 bg-surface'
                  }`}
                >
                  <span className="text-white font-medium">{type}</span>
                  {cardType === type && <CheckCircle size={18} className="text-brand" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 — Denomination + Quantity */}
        {step === 2 && (
          <div>
            <p className="text-muted text-sm mb-4">Select denomination (USD)</p>
            <div className="grid grid-cols-3 gap-3 mb-6">
              {DENOMINATIONS.map((d) => {
                const rate = brands.find(b => b.id === selectedBrand.id)
                  ?.rates.find(r => r.card_type === cardType && r.denomination === d);
                return (
                  <button
                    key={d}
                    onClick={() => setDenomination(d)}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      denomination === d ? 'border-brand bg-brand/10' : 'border-white/10 bg-surface'
                    } ${!rate ? 'opacity-40' : ''}`}
                    disabled={!rate}
                  >
                    <div className="text-white font-bold">${d}</div>
                    {rate && <div className="text-xs text-brand mt-0.5">₦{rate.naira_value?.toLocaleString()}</div>}
                    {!rate && <div className="text-xs text-muted mt-0.5">N/A</div>}
                  </button>
                );
              })}
            </div>

            <div className="mb-4">
              <label className="text-sm text-muted mb-2 block">Quantity</label>
              <div className="flex items-center gap-4 bg-surface rounded-xl p-4 border border-white/10">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-lg font-bold"
                >−</button>
                <span className="flex-1 text-center text-xl font-bold text-white">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(10, quantity + 1))}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-lg font-bold"
                >+</button>
              </div>
            </div>

            {currentRate && (
              <div className="bg-brand/10 border border-brand/20 rounded-xl p-4">
                <p className="text-sm text-muted">You will receive</p>
                <p className="text-2xl font-bold text-brand mt-1">
                  ₦{nairaValue.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-muted mt-1">
                  Rate: ₦{currentRate.rate_per_dollar.toLocaleString()} per $1
                </p>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 — Upload */}
        {step === 3 && (
          <div>
            {cardType === 'eCode' ? (
              <div>
                <label className="text-sm text-muted mb-2 block">Enter your eCode</label>
                <textarea
                  value={ecode}
                  onChange={(e) => setEcode(e.target.value)}
                  placeholder="Paste your gift card code here..."
                  rows={4}
                  className="w-full bg-surface border border-white/10 rounded-xl p-4 text-white font-mono text-sm resize-none focus:border-brand focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <p className="text-muted text-sm mb-4">Upload a clear photo of your gift card</p>
                {imagePreview ? (
                  <div className="relative">
                    <img src={imagePreview} alt="Card" className="w-full rounded-xl object-cover max-h-64" />
                    <button
                      onClick={() => { setImage(null); setImagePreview(''); }}
                      className="absolute top-2 right-2 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div
                    {...getRootProps()}
                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                      isDragActive ? 'border-brand bg-brand/5' : 'border-white/20 bg-surface'
                    }`}
                  >
                    <input {...getInputProps()} />
                    <Upload size={32} className="mx-auto mb-3 text-muted" />
                    <p className="text-white font-medium mb-1">Drag & drop or tap to upload</p>
                    <p className="text-xs text-muted">JPEG, PNG up to 5MB</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — Review */}
        {step === 4 && (
          <div>
            <p className="text-muted text-sm mb-4">Review your trade before submitting</p>
            <div className="bg-surface rounded-xl border border-white/10 divide-y divide-white/5">
              {[
                ['Card', selectedBrand?.name],
                ['Type', cardType],
                ['Denomination', `$${denomination}`],
                ['Quantity', quantity],
                ['Rate', `₦${currentRate?.rate_per_dollar?.toLocaleString()}/dollar`],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between px-4 py-3">
                  <span className="text-muted text-sm">{label}</span>
                  <span className="text-white text-sm font-medium">{value}</span>
                </div>
              ))}
              <div className="flex justify-between px-4 py-4">
                <span className="text-muted text-sm">You Receive</span>
                <span className="text-brand text-lg font-bold">
                  ₦{nairaValue.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {imagePreview && (
              <div className="mt-4">
                <p className="text-xs text-muted mb-2">Uploaded Card</p>
                <img src={imagePreview} alt="Card" className="w-full max-h-40 object-cover rounded-xl" />
              </div>
            )}

            <p className="text-xs text-muted mt-4 text-center">
              Processing time: 5–30 minutes. Payout within 5 minutes of approval.
            </p>
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="px-5 pb-6">
        {step < 4 ? (
          <button
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            className="w-full py-4 rounded-2xl bg-brand text-black font-bold text-base disabled:opacity-40 flex items-center justify-center gap-2"
          >
            Continue <ChevronRight size={18} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-brand text-black font-bold text-base disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <><div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Submitting...</>
            ) : (
              <><CheckCircle size={18} /> Submit Trade</>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, CheckCircle, ArrowLeft } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function KYCScreen() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [bvn, setBvn] = useState('');
  const [nin, setNin] = useState('');
  const [selfie, setSelfie] = useState(null);
  const [idCard, setIdCard] = useState(null);
  const [selfiePreview, setSelfiePreview] = useState('');
  const [idPreview, setIdPreview] = useState('');
  const [loading, setLoading] = useState(false);

  const onDropSelfie = useCallback((files) => {
    const file = files[0];
    if (file) { setSelfie(file); setSelfiePreview(URL.createObjectURL(file)); }
  }, []);

  const onDropId = useCallback((files) => {
    const file = files[0];
    if (file) { setIdCard(file); setIdPreview(URL.createObjectURL(file)); }
  }, []);

  const { getRootProps: getSelfieProps, getInputProps: getSelfieInput } = useDropzone({
    onDrop: onDropSelfie, accept: { 'image/*': [] }, maxFiles: 1,
  });
  const { getRootProps: getIdProps, getInputProps: getIdInput } = useDropzone({
    onDrop: onDropId, accept: { 'image/*': [] }, maxFiles: 1,
  });

  const handleSubmit = async () => {
    if (!bvn || bvn.length !== 11) { toast.error('Enter a valid 11-digit BVN'); return; }
    if (!nin || nin.length !== 11) { toast.error('Enter a valid 11-digit NIN'); return; }
    if (!selfie) { toast.error('Selfie photo is required'); return; }
    if (!idCard) { toast.error('ID card photo is required'); return; }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('bvn', bvn);
      formData.append('nin', nin);
      formData.append('selfie', selfie);
      formData.append('id_card', idCard);

      await api.post('/kyc/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      updateUser({ kyc_status: 'PENDING' });
      toast.success('KYC submitted! You will be verified within 24 hours.');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'KYC submission failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-base font-semibold text-white">Identity Verification</h1>
          <p className="text-xs text-muted">Required to start trading</p>
        </div>
      </div>

      <div className="px-5 pt-5 space-y-4">
        <div className="bg-brand/10 border border-brand/20 rounded-xl p-4 text-sm text-brand">
          Your information is encrypted and used only for identity verification. We comply with CBN guidelines.
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">Bank Verification Number (BVN)</label>
          <input
            type="text" inputMode="numeric" maxLength={11}
            placeholder="11-digit BVN" value={bvn}
            onChange={(e) => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
          />
          <p className="text-xs text-muted mt-1">Dial *565*0# on your registered line to get your BVN</p>
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">National Identification Number (NIN)</label>
          <input
            type="text" inputMode="numeric" maxLength={11}
            placeholder="11-digit NIN" value={nin}
            onChange={(e) => setNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
          />
        </div>

        <div>
          <label className="text-sm text-muted mb-2 block">Selfie Photo</label>
          {selfiePreview ? (
            <div className="relative">
              <img src={selfiePreview} alt="Selfie" className="w-full h-40 object-cover rounded-xl" />
              <button onClick={() => { setSelfie(null); setSelfiePreview(''); }}
                className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-lg">
                Retake
              </button>
            </div>
          ) : (
            <div {...getSelfieProps()}
              className="border-2 border-dashed border-white/20 rounded-xl p-6 text-center cursor-pointer bg-surface">
              <input {...getSelfieInput()} />
              <Camera size={28} className="mx-auto mb-2 text-muted" />
              <p className="text-white text-sm font-medium">Take or upload selfie</p>
              <p className="text-muted text-xs mt-0.5">Clear photo of your face</p>
            </div>
          )}
        </div>

        <div>
          <label className="text-sm text-muted mb-2 block">Government-Issued ID Card</label>
          {idPreview ? (
            <div className="relative">
              <img src={idPreview} alt="ID" className="w-full h-40 object-cover rounded-xl" />
              <button onClick={() => { setIdCard(null); setIdPreview(''); }}
                className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-lg">
                Change
              </button>
            </div>
          ) : (
            <div {...getIdProps()}
              className="border-2 border-dashed border-white/20 rounded-xl p-6 text-center cursor-pointer bg-surface">
              <input {...getIdInput()} />
              <Upload size={28} className="mx-auto mb-2 text-muted" />
              <p className="text-white text-sm font-medium">Upload ID Card</p>
              <p className="text-muted text-xs mt-0.5">NIN slip, Int'l passport, or Driver's license</p>
            </div>
          )}
        </div>

        <button onClick={handleSubmit} disabled={loading}
          className="btn-primary flex items-center justify-center gap-2">
          {loading ? (
            <><div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Submitting...</>
          ) : <><CheckCircle size={18} /> Submit for Verification</>}
        </button>
      </div>
    </div>
  );
}

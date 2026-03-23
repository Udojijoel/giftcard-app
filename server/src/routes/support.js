import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../services/prisma.js';

const router = Router();
router.use(authenticate);

router.get('/tickets', async (req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { user_id: req.user.id },
      include: { messages: { orderBy: { created_at: 'desc' }, take: 1 } },
      orderBy: { updated_at: 'desc' },
    });
    res.json({ success: true, data: { tickets } });
  } catch (err) { next(err); }
});

router.post('/tickets', async (req, res, next) => {
  try {
    const { subject, message, trade_id } = req.body;
    if (!subject || !message) return res.status(400).json({ success: false, message: 'Subject and message required' });

    const ticket = await prisma.$transaction(async (tx) => {
      const t = await tx.supportTicket.create({
        data: { user_id: req.user.id, trade_id: trade_id || null, subject },
      });
      await tx.supportMessage.create({
        data: { ticket_id: t.id, sender_id: req.user.id, message },
      });
      return t;
    });

    const io = req.app.get('io');
    io.to('admin').emit('support:new_ticket', { ticket_id: ticket.id, subject });

    res.status(201).json({ success: true, data: { ticket } });
  } catch (err) { next(err); }
});

router.get('/tickets/:id', async (req, res, next) => {
  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id: req.params.id, user_id: req.user.id },
      include: {
        messages: {
          orderBy: { created_at: 'asc' },
          include: { sender: { select: { id: true, full_name: true, role: true } } },
        },
      },
    });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: { ticket } });
  } catch (err) { next(err); }
});

router.post('/tickets/:id/messages', async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message required' });

    const ticket = await prisma.supportTicket.findFirst({
      where: { id: req.params.id, user_id: req.user.id },
    });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

    const msg = await prisma.supportMessage.create({
      data: { ticket_id: ticket.id, sender_id: req.user.id, message },
      include: { sender: { select: { id: true, full_name: true, role: true } } },
    });

    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { updated_at: new Date() },
    });

    const io = req.app.get('io');
    io.to(`ticket:${ticket.id}`).emit('support:message', msg);
    io.to('admin').emit('support:new_message', { ticket_id: ticket.id });

    res.json({ success: true, data: { message: msg } });
  } catch (err) { next(err); }
});

export default router;

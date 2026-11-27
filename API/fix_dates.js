const mongoose = require('mongoose');
const JournalOperation = require('./modules/finance/models/JournalOperation');

mongoose.connect('mongodb://localhost:27017/ez_kra').then(async () => {
  const badOps = await JournalOperation.find({ date_paiement: { $lt: new Date('2000-01-01') } });
  for (let op of badOps) {
    const d = new Date(op.date_paiement);
    d.setFullYear(2026);
    op.date_paiement = d;
    await op.save();
    console.log('Fixed:', op._id);
  }
  
  const badOpsPiece = await JournalOperation.find({ date_piece: { $lt: new Date('2000-01-01') } });
  for (let op of badOpsPiece) {
    const d = new Date(op.date_piece);
    d.setFullYear(2026);
    op.date_piece = d;
    await op.save();
    console.log('Fixed piece:', op._id);
  }
  
  process.exit(0);
});

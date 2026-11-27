const mongoose = require('mongoose');
const JournalOperation = require('./modules/finance/models/JournalOperation');

mongoose.connect('mongodb://localhost:27017/ez_kra').then(async () => {
  const minDatePaiement = await JournalOperation.findOne({ date_paiement: { $ne: null } }).sort({ date_paiement: 1 });
  const maxDatePaiement = await JournalOperation.findOne({ date_paiement: { $ne: null } }).sort({ date_paiement: -1 });
  console.log('Min Date Paiement:', minDatePaiement?.date_paiement);
  console.log('Max Date Paiement:', maxDatePaiement?.date_paiement);
  
  const minDate = await JournalOperation.findOne().sort({ date: 1 });
  console.log('Min Date:', minDate?.date);
  
  process.exit(0);
});

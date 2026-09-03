const mongoose = require('mongoose'); 
require('dotenv').config({path: '.env'}); 
mongoose.connect(process.env.MONGODB_URI).then(async () => { 
  const db = mongoose.connection.db; 
  await db.collection('projects').updateMany({}, { $set: { solde_initial_du_compte: 495000 } }); 
  console.log('Fixed'); 
  process.exit(0); 
});

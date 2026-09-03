const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  console.log('Connected to DB');
  const db = mongoose.connection.db;
  const projectsCol = db.collection('projects');
  
  const projects = await projectsCol.find({ beneficiaire: { $exists: true } }).toArray();
  let count = 0;
  for (let p of projects) {
    if (p.beneficiaire) {
      await projectsCol.updateOne(
        { _id: p._id },
        { 
          $set: { beneficiaires: [p.beneficiaire] },
          $unset: { beneficiaire: "" }
        }
      );
      count++;
    } else {
        await projectsCol.updateOne(
            { _id: p._id },
            { 
              $set: { beneficiaires: [] },
              $unset: { beneficiaire: "" }
            }
          );
    }
  }
  
  console.log(`Migrated ${count} projects. Migration complete.`);
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});

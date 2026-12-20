// Cree le premier ADMIN + un equipement et une parcelle de depart.
// Lancer depuis le dossier backend : npm run seed
const connectDb = require('../backend/src/config/db');
const User = require('../backend/src/models/User');
const Device = require('../backend/src/models/Device');
const Parcel = require('../backend/src/models/Parcel');
const { hash } = require('../backend/src/services/password');

async function seed() {
  const email = (process.env.SEED_ADMIN_EMAIL || '').toLowerCase();
  const motDePasse = process.env.SEED_ADMIN_PASSWORD || '';
  if (!email || motDePasse.length < 10) {
    console.error('SEED_ADMIN_EMAIL et SEED_ADMIN_PASSWORD (10 caracteres minimum) sont obligatoires dans .env');
    process.exit(1);
  }

  await connectDb();

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name: process.env.SEED_ADMIN_NAME || 'Administrateur',
      email,
      password: await hash(motDePasse),
      role: 'ADMIN'
    });
    console.log('ADMIN cree :', email);
  } else {
    console.log('ADMIN deja present :', email);
  }

  let device = await Device.findOne({ deviceId: 'esp32-irr-01' });
  if (!device) {
    device = await Device.create({ deviceId: 'esp32-irr-01', name: 'ESP32 irrigation' });
    console.log('Equipement cree : esp32-irr-01');
  }

  if (!(await Parcel.findOne({ deviceId: device.deviceId }))) {
    await Parcel.create({ name: 'Parcelle 1', deviceId: device.deviceId });
    console.log('Parcelle creee : Parcelle 1');
  }

  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});

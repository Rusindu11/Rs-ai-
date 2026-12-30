// Vehicle catalogue. Numbers are gameplay tuning, not real manufacturer specs.
// Speeds in m/s (1 m/s = 3.6 km/h).

export const VEHICLES = {
  tuktuk: {
    id: 'tuktuk', name: 'Tuk-Tuk', nameSi: 'ටුක් ටුක්', price: 1500,
    maxSpeed: 14, accel: 4.0, brake: 9, maxSteer: 0.75, grip: 3.0,
    wheelbase: 2.0, mass: 350, maxHp: 100, tank: 40,
    size: { w: 1.5, h: 1.9, l: 2.8 }, body: 'tuktuk', defaultPaint: '#1f9d55',
  },
  sedan: {
    id: 'sedan', name: 'City Sedan', nameSi: 'සිටි සෙඩාන්', price: 12000,
    maxSpeed: 35, accel: 6.0, brake: 12, maxSteer: 0.6, grip: 4.0,
    wheelbase: 2.7, mass: 1300, maxHp: 120, tank: 50,
    size: { w: 1.8, h: 1.4, l: 4.6 }, body: 'sedan', defaultPaint: '#d9dde3',
  },
  suv: {
    id: 'suv', name: 'Hill Country SUV', nameSi: 'කඳුකර SUV', price: 25000,
    maxSpeed: 33, accel: 5.5, brake: 12, maxSteer: 0.55, grip: 3.5,
    wheelbase: 2.8, mass: 1900, maxHp: 160, tank: 70,
    size: { w: 2.0, h: 1.8, l: 4.8 }, body: 'suv', defaultPaint: '#5b4636',
  },
  sports: {
    id: 'sports', name: 'Sports Coupe', nameSi: 'ස්පෝට්ස් කූප්', price: 60000,
    maxSpeed: 48, accel: 9.0, brake: 16, maxSteer: 0.5, grip: 5.0,
    wheelbase: 2.6, mass: 1400, maxHp: 130, tank: 60,
    size: { w: 1.9, h: 1.2, l: 4.4 }, body: 'sports', defaultPaint: '#c2182b',
  },
  supercar: {
    id: 'supercar', name: 'Supercar GT', nameSi: 'සුපර්කාර් GT', price: 150000,
    maxSpeed: 65, accel: 13.0, brake: 20, maxSteer: 0.45, grip: 6.0,
    wheelbase: 2.7, mass: 1500, maxHp: 140, tank: 70,
    size: { w: 2.0, h: 1.1, l: 4.5 }, body: 'supercar', defaultPaint: '#f2c200',
  },
};

export const PAINT_OPTIONS = [
  { id: 'white', color: '#d9dde3', price: 500 },
  { id: 'red', color: '#c2182b', price: 500 },
  { id: 'blue', color: '#1f5fbf', price: 500 },
  { id: 'black', color: '#15171c', price: 500 },
  { id: 'yellow', color: '#f2c200', price: 500 },
];

export function getVehicle(id) {
  const v = VEHICLES[id];
  if (!v) throw new Error(`Unknown vehicle: ${id}`);
  return v;
}

// 0=Sun, 1=Mon, ..., 6=Sat
export const WORK_DAYS = [
    { name: 'Lunes', dayIndex: 1 },
    { name: 'Martes', dayIndex: 2 },
    { name: 'Miércoles', dayIndex: 3 },
    { name: 'Jueves', dayIndex: 4 },
    { name: 'Viernes', dayIndex: 5 },
    { name: 'Sábado', dayIndex: 6 },
];

export const SERVICE_TYPES = [
    'Housekeeping',
    'Limpieza profunda',
    'Lavado y desinfección de colchones',
    'Limpieza y desinfección de colchones',
    'Lavado y desinfección de muebles',
    'Limpieza y desinfección de muebles',
    'Oficinas',
];

export const MIN_SERVICES_PER_WEEK = 3;

export const LIMA_DISTRICTS = [
  'Ancón', 'Ate', 'Barranco', 'Bellavista', 'Breña', 'Callao', 'Carabayllo', 
  'Carmen de La Legua-Reynoso', 'Chaclacayo', 'Chorrillos', 'Cieneguilla', 'Comas', 
  'El Agustino', 'Independencia', 'Jesús María', 'La Molina', 'La Perla', 'La Punta', 
  'La Victoria', 'Lima', 'Lince', 'Los Olivos', 'Lurigancho-Chosica', 'Lurín', 
  'Magdalena del Mar', 'Mi Perú', 'Miraflores', 'Pachacámac', 'Pucusana', 'Pueblo Libre', 
  'Puente Piedra', 'Punta Hermosa', 'Punta Negra', 'Rímac', 'San Bartolo', 'San Borja', 
  'San Isidro', 'San Juan de Lurigancho', 'San Juan de Miraflores', 'San Luis', 
  'San Martín de Porres', 'San Miguel', 'Santa Anita', 'Santa María del Mar', 
  'Santa Rosa', 'Santiago de Surco', 'Surquillo', 'Ventanilla', 'Villa El Salvador', 
  'Villa María del Triunfo'
].sort();

export const COVERED_DISTRICTS = ['Santiago de Surco', 'Miraflores', 'San Miguel', 'Callao', 'Independencia', 'Los Olivos', 'San Martín de Porres'];
export const SURCHARGE_DISTRICTS = ['La Molina'];
export const UNCOVERED_DISTRICTS = ['Ventanilla', 'Santa Anita', 'Carabayllo', 'Comas', 'El Agustino', 'Puente Piedra', 'Villa El Salvador'];

export const PERUVIAN_HOLIDAYS_2025_MAP: Record<string, string> = {
  '2025-01-01': 'Año Nuevo',
  '2025-04-17': 'Jueves Santo',
  '2025-04-18': 'Viernes Santo',
  '2025-05-01': 'Día del Trabajo',
  '2025-06-07': 'Batalla de Arica y Día de la Bandera',
  '2025-06-29': 'San Pedro y San Pablo',
  '2025-07-23': 'Día de la Fuerza Aérea del Perú',
  '2025-07-28': 'Fiestas Patrias',
  '2025-07-29': 'Fiestas Patrias',
  '2025-08-06': 'Batalla de Junín',
  '2025-08-30': 'Santa Rosa de Lima',
  '2025-10-08': 'Combate de Angamos',
  '2025-11-01': 'Día de Todos los Santos',
  '2025-12-08': 'Inmaculada Concepción',
  '2025-12-09': 'Batalla de Ayacucho',
  '2025-12-25': 'Navidad',
};
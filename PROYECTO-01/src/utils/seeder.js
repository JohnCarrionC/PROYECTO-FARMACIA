import { Medicine, Batch, Customer } from '../models/index.js';

export const seedDatabase = async () => {
  try {
    const medicineCount = await Medicine.count();
    
    if (medicineCount === 0) {
      console.log('[Seeder] Sembrando catálogo inicial de medicamentos y lotes...');

      // 1. Crear Medicamentos
      const medicinesData = [
        {
          name: 'Amoxicilina + Ác. Clavulánico 500/125mg',
          genericName: 'Amoxicilina / Ácido Clavulánico',
          category: 'Antibióticos',
          presentation: 'Caja x 14 Tabletas Recubiertas',
          laboratory: 'Genfar',
          price: 34.50,
          costPrice: 18.00,
          requiresPrescription: true,
          minStockAlert: 15,
          barcode: '7750123450012',
          description: 'Antibiótico bactericida de amplio espectro para infecciones respiratorias, otorrinolaringológicas y urinarias.'
        },
        {
          name: 'Azitromicina 500mg',
          genericName: 'Azitromicina',
          category: 'Antibióticos',
          presentation: 'Caja x 3 Comprimidos',
          laboratory: 'Bayer',
          price: 28.00,
          costPrice: 14.50,
          requiresPrescription: true,
          minStockAlert: 10,
          barcode: '7750123450029',
          description: 'Macrólido para infecciones del tracto respiratorio inferior y superior.'
        },
        {
          name: 'Paracetamol 500mg Forte',
          genericName: 'Paracetamol',
          category: 'Analgésicos y Antipiréticos',
          presentation: 'Caja x 100 Tabletas',
          laboratory: 'Medifarma',
          price: 15.00,
          costPrice: 6.50,
          requiresPrescription: false,
          minStockAlert: 25,
          barcode: '7750123450036',
          description: 'Tratamiento sintomático del dolor leve a moderado y estados febriles.'
        },
        {
          name: 'Ibuprofeno 400mg Softgel',
          genericName: 'Ibuprofeno',
          category: 'Antiinflamatorios',
          presentation: 'Caja x 30 Cápsulas Blandas',
          laboratory: 'Bagó',
          price: 22.50,
          costPrice: 11.00,
          requiresPrescription: false,
          minStockAlert: 20,
          barcode: '7750123450043',
          description: 'Antiinflamatorio no esteroideo (AINE) con rápida acción analgésica.'
        },
        {
          name: 'Omeprazol 20mg Cápsulas',
          genericName: 'Omeprazol',
          category: 'Gastrointestinal',
          presentation: 'Caja x 30 Cápsulas con Gránulos con Recubrimiento Entérico',
          laboratory: 'Genfar',
          price: 18.90,
          costPrice: 8.00,
          requiresPrescription: false,
          minStockAlert: 15,
          barcode: '7750123450050',
          description: 'Inhibidor de la bomba de protones para gastritis, reflujo gastroesofágico y úlceras pépticas.'
        },
        {
          name: 'Cetirizina 10mg',
          genericName: 'Cetirizina Diclorhidrato',
          category: 'Antihistamínicos',
          presentation: 'Caja x 20 Tabletas',
          laboratory: 'Roemmers',
          price: 19.50,
          costPrice: 9.00,
          requiresPrescription: false,
          minStockAlert: 10,
          barcode: '7750123450067',
          description: 'Antihistamínico de segunda generación para rinitis alérgica y urticaria.'
        },
        {
          name: 'Losartán Potásico 50mg',
          genericName: 'Losartán Potásico',
          category: 'Cardiovascular',
          presentation: 'Caja x 30 Comprimidos Recubiertos',
          laboratory: 'Novartis',
          price: 42.00,
          costPrice: 22.00,
          requiresPrescription: true,
          minStockAlert: 15,
          barcode: '7750123450074',
          description: 'Antihipertensivo antagonista de los receptores de angiotensina II (ARA II).'
        },
        {
          name: 'Salbutamol Inhalador 100mcg',
          genericName: 'Salbutamol Sulfato',
          category: 'Respiratorio',
          presentation: 'Frasco Inhalador x 200 Dosis',
          laboratory: 'GlaxoSmithKline',
          price: 36.00,
          costPrice: 19.00,
          requiresPrescription: true,
          minStockAlert: 8,
          barcode: '7750123450081',
          description: 'Broncodilatador de acción rápida para crisis asmáticas y broncoespasmo.'
        },
        {
          name: 'Vitamina C 1000mg + Zinc',
          genericName: 'Ácido Ascórbico / Zinc',
          category: 'Vitaminas y Suplementos',
          presentation: 'Tubo x 10 Tabletas Efervescentes Sabor Naranja',
          laboratory: 'Bayer',
          price: 24.90,
          costPrice: 12.00,
          requiresPrescription: false,
          minStockAlert: 12,
          barcode: '7750123450098',
          description: 'Suplemento antioxidante que contribuye al funcionamiento óptimo del sistema inmune.'
        }
      ];

      const createdMeds = await Medicine.bulkCreate(medicinesData);
      console.log(`[Seeder] ${createdMeds.length} medicamentos insertados con éxito.`);

      // 2. Sembrar Lotes con fechas variadas (FEFO y Alertas Sanitarias)
      const batchesData = [
        // Amoxicilina (Lote 1 vence pronto en 45 días, Lote 2 vence en 2028)
        {
          medicineId: createdMeds[0].id,
          lotNumber: 'LT-AMX-2401',
          manufactureDate: '2024-03-10',
          expiryDate: '2026-10-15', // Próximo a vencer (Alerta FEFO)
          initialQuantity: 50,
          currentQuantity: 12,
          status: 'AVAILABLE',
          notes: 'Lote próximo a vencer, priorizar salida FEFO'
        },
        {
          medicineId: createdMeds[0].id,
          lotNumber: 'LT-AMX-2508',
          manufactureDate: '2025-08-01',
          expiryDate: '2028-08-01',
          initialQuantity: 100,
          currentQuantity: 85,
          status: 'AVAILABLE',
          notes: 'Lote nuevo'
        },
        // Azitromicina (Lote con stock bajo)
        {
          medicineId: createdMeds[1].id,
          lotNumber: 'LT-AZI-2511',
          manufactureDate: '2025-05-15',
          expiryDate: '2027-11-30',
          initialQuantity: 30,
          currentQuantity: 6, // Bajo stock
          status: 'AVAILABLE',
          notes: 'Stock bajo en anaquel'
        },
        // Paracetamol (Dos lotes activos)
        {
          medicineId: createdMeds[2].id,
          lotNumber: 'LT-PAR-2409',
          manufactureDate: '2024-09-01',
          expiryDate: '2027-04-30',
          initialQuantity: 150,
          currentQuantity: 40,
          status: 'AVAILABLE',
          notes: 'Dispensación rápida'
        },
        {
          medicineId: createdMeds[2].id,
          lotNumber: 'LT-PAR-2512',
          manufactureDate: '2025-10-12',
          expiryDate: '2028-10-12',
          initialQuantity: 200,
          currentQuantity: 180,
          status: 'AVAILABLE',
          notes: 'Almacén central'
        },
        // Ibuprofeno
        {
          medicineId: createdMeds[3].id,
          lotNumber: 'LT-IBU-2503',
          manufactureDate: '2025-03-01',
          expiryDate: '2027-09-15',
          initialQuantity: 80,
          currentQuantity: 35,
          status: 'AVAILABLE',
          notes: 'Presentación cápsula blanda'
        },
        // Omeprazol (Lote por vencer en 30 días para alertas)
        {
          medicineId: createdMeds[4].id,
          lotNumber: 'LT-OME-2405',
          manufactureDate: '2024-05-20',
          expiryDate: '2026-09-30', // Alerta crítica (<30 días)
          initialQuantity: 60,
          currentQuantity: 8,
          status: 'AVAILABLE',
          notes: 'Alerta de vencimiento cercano'
        },
        {
          medicineId: createdMeds[4].id,
          lotNumber: 'LT-OME-2510',
          manufactureDate: '2025-10-01',
          expiryDate: '2028-05-30',
          initialQuantity: 100,
          currentQuantity: 92,
          status: 'AVAILABLE',
          notes: 'Lote de reserva'
        },
        // Cetirizina
        {
          medicineId: createdMeds[5].id,
          lotNumber: 'LT-CET-2502',
          manufactureDate: '2025-02-14',
          expiryDate: '2027-08-20',
          initialQuantity: 40,
          currentQuantity: 25,
          status: 'AVAILABLE',
          notes: 'Ubicación: Cajón B-3'
        },
        // Losartán Potásico (Crónicos)
        {
          medicineId: createdMeds[6].id,
          lotNumber: 'LT-LOS-2506',
          manufactureDate: '2025-06-01',
          expiryDate: '2028-06-01',
          initialQuantity: 50,
          currentQuantity: 30,
          status: 'AVAILABLE',
          notes: 'Control hipertensión'
        },
        // Salbutamol
        {
          medicineId: createdMeds[7].id,
          lotNumber: 'LT-SAL-2501',
          manufactureDate: '2025-01-10',
          expiryDate: '2027-07-15',
          initialQuantity: 25,
          currentQuantity: 14,
          status: 'AVAILABLE',
          notes: 'Almacenar a menos de 30°C'
        },
        // Vitamina C
        {
          medicineId: createdMeds[8].id,
          lotNumber: 'LT-VIT-2504',
          manufactureDate: '2025-04-18',
          expiryDate: '2027-10-31',
          initialQuantity: 60,
          currentQuantity: 48,
          status: 'AVAILABLE',
          notes: 'Exhibidor mostrador'
        },
        // Lote vencido de prueba (Bloqueo sanitario)
        {
          medicineId: createdMeds[1].id,
          lotNumber: 'LT-AZI-2301-EXP',
          manufactureDate: '2023-01-15',
          expiryDate: '2025-08-01', // Ya vencido
          initialQuantity: 20,
          currentQuantity: 5,
          status: 'EXPIRED',
          notes: 'LOTE VENCIDO: Separado para destrucción / devolución a laboratorio'
        }
      ];

      await Batch.bulkCreate(batchesData);
      console.log(`[Seeder] ${batchesData.length} lotes con trazabilidad y vencimientos insertados.`);
    }

    // 3. Crear Pacientes / Clientes Iniciales
    const customerCount = await Customer.count();
    if (customerCount === 0) {
      console.log('[Seeder] Sembrando pacientes y clientes de prueba...');
      await Customer.bulkCreate([
        {
          name: 'Dr. Alejandro Morales Ramos',
          documentNumber: '10458796',
          email: 'alejandro.morales@salud.pe',
          phone: '+51 984123456',
          insuranceProvider: 'EsSalud',
          allergies: 'Ninguna conocida'
        },
        {
          name: 'Lucía Fernández Castillo',
          documentNumber: '44589214',
          email: 'lucia.fernandez@gmail.com',
          phone: '+51 976543210',
          insuranceProvider: 'Rímac Seguros',
          allergies: 'Alérgica a la Penicilina'
        },
        {
          name: 'Carlos Alberto Valdivia',
          documentNumber: '09874512',
          email: 'carlos.valdivia@outlook.com',
          phone: '+51 991827364',
          insuranceProvider: 'Pacífico',
          allergies: 'Hipertenso / Diabético'
        },
        {
          name: 'Mariana Silva Torres',
          documentNumber: '71258963',
          email: 'mariana.silva@yahoo.com',
          phone: '+51 954321789',
          insuranceProvider: 'Particular',
          allergies: 'Asmática'
        }
      ]);
      console.log('[Seeder] Pacientes iniciales insertados con éxito.');
    }
  } catch (error) {
    console.error('[Seeder] Error al sembrar datos farmacéuticos:', error.message);
  }
};

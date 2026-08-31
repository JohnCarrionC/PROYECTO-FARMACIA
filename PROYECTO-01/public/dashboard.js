/* ==========================================================
   FARMACARE PRO - LÓGICA FRONTEND DEL SISTEMA FARMACÉUTICO
   ========================================================== */

// Estado global de la aplicación
let state = {
  medicines: [],
  batches: [],
  customers: [],
  sales: [],
  stats: null,
  cart: [] // { medicineId, name, presentation, price, quantity, maxStock, requiresPrescription }
};

// ==========================================
// 1. INICIALIZACIÓN Y SINCRONIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {
  showToast('Iniciando FarmaCare Pro (MySQL :3308)...', 'success');
  await refreshData();
});

// Sincroniza datos desde la API REST
async function refreshData() {
  try {
    const [medsRes, batchesRes, custsRes, salesRes, statsRes] = await Promise.all([
      fetch('/api/medicines'),
      fetch('/api/batches'),
      fetch('/api/customers'),
      fetch('/api/sales'),
      fetch('/api/dashboard/stats')
    ]);

    if (!medsRes.ok || !batchesRes.ok || !custsRes.ok || !salesRes.ok) {
      throw new Error('Error al consultar los servicios del servidor.');
    }

    state.medicines = await medsRes.json();
    state.batches = await batchesRes.json();
    state.customers = await custsRes.json();
    state.sales = await salesRes.json();
    if (statsRes.ok) {
      state.stats = await statsRes.json();
    }

    // Renderizar vistas
    updateOverviewStats();
    renderMedicines();
    renderBatches();
    renderCustomers();
    populateSelects();
    renderSalesHistory();

  } catch (error) {
    console.error('Error al sincronizar datos:', error);
    showToast('Error al conectar con la base de datos MySQL (pharmacy_sales_db en puerto 3308).', 'error');
  }
}

// Navegación entre pestañas
function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-pill').forEach(b => b.classList.remove('active'));

  const targetPanel = document.getElementById(`tab-${tabId}`);
  const targetBtn = document.getElementById(`btn-tab-${tabId}`);

  if (targetPanel) targetPanel.classList.add('active');
  if (targetBtn) targetBtn.classList.add('active');
}

// Alternar visibilidad de formularios
function toggleForm(formContainerId) {
  const container = document.getElementById(formContainerId);
  if (container) {
    container.classList.toggle('hidden');
  }
}

// ==========================================
// 2. DASHBOARD Y KPIS SANITARIOS
// ==========================================
function updateOverviewStats() {
  if (state.stats && state.stats.summary) {
    const s = state.stats.summary;
    document.getElementById('stat-total-revenue').innerText = `S/ ${parseFloat(s.totalRevenue).toFixed(2)}`;
    document.getElementById('stat-total-medicines').innerText = s.totalMedicines;
    document.getElementById('stat-total-patients').innerText = s.totalPatients;
    document.getElementById('stat-total-sales').innerText = s.totalSales;
    document.getElementById('stat-expiring-batches').innerText = s.expiringBatchesCount;
    document.getElementById('stat-expired-batches').innerText = s.expiredBatchesCount;
  } else {
    const totalRev = state.sales
      .filter(s => s.status === 'COMPLETED')
      .reduce((acc, s) => acc + parseFloat(s.totalAmount), 0);
    document.getElementById('stat-total-revenue').innerText = `S/ ${totalRev.toFixed(2)}`;
    document.getElementById('stat-total-medicines').innerText = state.medicines.length;
    document.getElementById('stat-total-patients').innerText = state.customers.length;
    document.getElementById('stat-total-sales').innerText = state.sales.length;
  }

  // Tabla de lotes por vencer en el Overview
  const expiringTbody = document.getElementById('overview-expiring-table');
  expiringTbody.innerHTML = '';

  const criticalBatches = state.batches
    .filter(b => b.status === 'AVAILABLE' && b.currentQuantity > 0 && b.daysUntilExpiry <= 60)
    .slice(0, 5);

  if (criticalBatches.length === 0) {
    expiringTbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">No hay lotes con alerta de caducidad cercana.</td></tr>';
  } else {
    criticalBatches.forEach(b => {
      let badgeClass = b.daysUntilExpiry < 0 ? 'badge-expired' : (b.daysUntilExpiry <= 30 ? 'badge-critical' : 'badge-warning');
      let statusLabel = b.daysUntilExpiry < 0 ? 'Caducado' : `${b.daysUntilExpiry} d`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${b.medicine ? b.medicine.name : 'Fármaco'}</strong></td>
        <td><code>${b.lotNumber}</code></td>
        <td>${b.expiryDate}</td>
        <td><span class="badge ${badgeClass}">${statusLabel}</span></td>
        <td><strong>${b.currentQuantity}</strong> uds.</td>
      `;
      expiringTbody.appendChild(tr);
    });
  }

  // Tabla de últimas ventas en el Overview
  const recentSalesTbody = document.getElementById('overview-recent-sales-table');
  recentSalesTbody.innerHTML = '';

  const recent = state.sales.slice(0, 5);
  if (recent.length === 0) {
    recentSalesTbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-muted">No hay dispensaciones registradas.</td></tr>';
  } else {
    recent.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong><code>${s.receiptNumber}</code></strong></td>
        <td>${s.customer ? s.customer.name : 'Particular'}</td>
        <td><strong>S/ ${parseFloat(s.totalAmount).toFixed(2)}</strong></td>
        <td>
          <button class="btn btn-sm btn-glass" onclick="openSaleModal(${s.id})">
            <i class="fa-solid fa-eye text-indigo"></i>
          </button>
        </td>
      `;
      recentSalesTbody.appendChild(tr);
    });
  }
}

// ==========================================
// 3. CATÁLOGO DE MEDICAMENTOS (VADEMÉCUM)
// ==========================================
function renderMedicines(filteredMedicines = null) {
  const container = document.getElementById('medicines-list-container');
  container.innerHTML = '';

  const list = filteredMedicines || state.medicines;

  if (list.length === 0) {
    container.innerHTML = '<div class="text-center py-5" style="grid-column: 1/-1;"><p class="text-muted">No se encontraron medicamentos en el vademécum.</p></div>';
    return;
  }

  list.forEach(med => {
    let stockClass = 'in-stock';
    let stockText = `${med.totalStock} unidades`;

    if (med.totalStock === 0) {
      stockClass = 'out-of-stock';
      stockText = 'Agotado';
    } else if (med.isLowStock) {
      stockClass = 'low-stock';
      stockText = `Stock Bajo (${med.totalStock})`;
    }

    const prescriptionBadge = med.requiresPrescription
      ? '<span class="badge badge-prescription"><i class="fa-solid fa-file-prescription"></i> Receta Médica (Rx)</span>'
      : '<span class="badge badge-otc"><i class="fa-solid fa-hand-holding-medical"></i> Venta Libre</span>';

    const card = document.createElement('div');
    card.className = 'med-card';
    card.innerHTML = `
      <div>
        <div class="med-card-top">
          <span class="category-pill">${med.category}</span>
          ${prescriptionBadge}
        </div>
        <h4>${med.name}</h4>
        <p class="generic-label"><i class="fa-solid fa-dna"></i> ${med.genericName}</p>
        
        <div class="med-details-list">
          <span><i class="fa-solid fa-box-open"></i> ${med.presentation}</span>
          <span><i class="fa-solid fa-industry"></i> Lab: <strong>${med.laboratory}</strong></span>
          <span><i class="fa-solid fa-boxes-stacked"></i> Lotes vigentes: <strong>${med.activeBatchesCount || (med.batches ? med.batches.length : 0)}</strong></span>
        </div>
      </div>

      <div class="med-card-footer">
        <span class="price-tag">S/ ${parseFloat(med.price).toFixed(2)}</span>
        <span class="stock-meter-tag ${stockClass}">${stockText}</span>
      </div>
    `;
    container.appendChild(card);
  });
}

function filterMedicines() {
  const searchQuery = document.getElementById('search-medicine').value.toLowerCase();
  const categoryFilter = document.getElementById('filter-category').value;
  const prescriptionFilter = document.getElementById('filter-prescription').value;
  const stockFilter = document.getElementById('filter-stock').value;

  const filtered = state.medicines.filter(med => {
    const matchesSearch =
      med.name.toLowerCase().includes(searchQuery) ||
      med.genericName.toLowerCase().includes(searchQuery) ||
      med.laboratory.toLowerCase().includes(searchQuery);

    const matchesCategory = categoryFilter === '' || med.category.toLowerCase().includes(categoryFilter.toLowerCase());

    const matchesPrescription =
      prescriptionFilter === '' ||
      (prescriptionFilter === 'true' && med.requiresPrescription) ||
      (prescriptionFilter === 'false' && !med.requiresPrescription);

    const matchesStock = stockFilter === '' || (stockFilter === 'low' && med.isLowStock);

    return matchesSearch && matchesCategory && matchesPrescription && matchesStock;
  });

  renderMedicines(filtered);
}

async function handleCreateMedicine(event) {
  event.preventDefault();

  const payload = {
    name: document.getElementById('med-name').value.trim(),
    genericName: document.getElementById('med-generic').value.trim(),
    category: document.getElementById('med-category').value,
    presentation: document.getElementById('med-presentation').value.trim(),
    laboratory: document.getElementById('med-laboratory').value.trim(),
    price: parseFloat(document.getElementById('med-price').value),
    costPrice: document.getElementById('med-cost').value ? parseFloat(document.getElementById('med-cost').value) : 0,
    minStockAlert: parseInt(document.getElementById('med-min-stock').value) || 10,
    barcode: document.getElementById('med-barcode').value.trim(),
    requiresPrescription: document.getElementById('med-prescription').checked
  };

  const batchNumber = document.getElementById('med-batch-number').value.trim();
  const batchExpiry = document.getElementById('med-batch-expiry').value;
  const batchQty = document.getElementById('med-batch-qty').value;

  if (batchNumber && batchExpiry && batchQty) {
    payload.initialBatch = {
      lotNumber: batchNumber,
      expiryDate: batchExpiry,
      quantity: parseInt(batchQty)
    };
  }

  try {
    const response = await fetch('/api/medicines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'Error al crear medicamento.');
    }

    showToast('¡Medicamento registrado con éxito!', 'success');
    document.getElementById('new-medicine-form').reset();
    toggleForm('medicine-form-container');
    await refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ==========================================
// 4. GESTIÓN DE LOTES Y VENCIMIENTOS
// ==========================================
function renderBatches(filteredBatches = null) {
  const tbody = document.querySelector('#batches-table tbody');
  tbody.innerHTML = '';

  const list = filteredBatches || state.batches;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-muted">No hay lotes registrados para el filtro seleccionado.</td></tr>';
    return;
  }

  list.forEach(b => {
    let semaphoreBadge = '';
    if (b.status === 'QUARANTINE') {
      semaphoreBadge = '<span class="badge badge-quarantine"><i class="fa-solid fa-lock"></i> Cuarentena</span>';
    } else if (b.daysUntilExpiry < 0 || b.status === 'EXPIRED') {
      semaphoreBadge = '<span class="badge badge-expired"><i class="fa-solid fa-ban"></i> Caducado</span>';
    } else if (b.daysUntilExpiry <= 30) {
      semaphoreBadge = `<span class="badge badge-critical"><i class="fa-solid fa-triangle-exclamation"></i> Crítico (${b.daysUntilExpiry} d)</span>`;
    } else if (b.daysUntilExpiry <= 90) {
      semaphoreBadge = `<span class="badge badge-warning"><i class="fa-solid fa-clock"></i> Advertencia (${b.daysUntilExpiry} d)</span>`;
    } else {
      semaphoreBadge = `<span class="badge badge-good"><i class="fa-solid fa-check"></i> Óptimo (${b.daysUntilExpiry} d)</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong><code>${b.lotNumber}</code></strong></td>
      <td>
        <div><strong>${b.medicine ? b.medicine.name : 'Fármaco'}</strong></div>
        <small class="text-muted">${b.medicine ? b.medicine.presentation : ''}</small>
      </td>
      <td><strong>${b.expiryDate}</strong></td>
      <td>${b.daysUntilExpiry < 0 ? 'Vencido hace ' + Math.abs(b.daysUntilExpiry) + ' d' : b.daysUntilExpiry + ' días'}</td>
      <td>${semaphoreBadge}</td>
      <td>${b.initialQuantity}</td>
      <td><strong>${b.currentQuantity}</strong></td>
      <td><span class="status-chip ${b.currentQuantity === 0 ? 'cancelled' : 'completed'}">${b.status}</span></td>
      <td>
        <button class="btn btn-sm btn-secondary" title="Alternar Cuarentena" onclick="toggleBatchQuarantine(${b.id}, '${b.status}')">
          <i class="fa-solid ${b.status === 'QUARANTINE' ? 'fa-lock-open text-emerald' : 'fa-lock text-amber'}"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function filterBatchesUI() {
  const searchQuery = document.getElementById('search-batch').value.toLowerCase();
  const statusFilter = document.getElementById('filter-batch-status').value;

  const filtered = state.batches.filter(b => {
    const medName = b.medicine ? b.medicine.name.toLowerCase() : '';
    const matchesSearch = b.lotNumber.toLowerCase().includes(searchQuery) || medName.includes(searchQuery);

    let matchesStatus = true;
    if (statusFilter === 'GOOD') matchesStatus = b.daysUntilExpiry > 90 && b.status === 'AVAILABLE';
    else if (statusFilter === 'WARNING') matchesStatus = b.daysUntilExpiry > 30 && b.daysUntilExpiry <= 90 && b.status === 'AVAILABLE';
    else if (statusFilter === 'CRITICAL') matchesStatus = b.daysUntilExpiry >= 0 && b.daysUntilExpiry <= 30 && b.status === 'AVAILABLE';
    else if (statusFilter === 'EXPIRED') matchesStatus = b.daysUntilExpiry < 0 || b.status === 'EXPIRED';
    else if (statusFilter === 'QUARANTINE') matchesStatus = b.status === 'QUARANTINE';

    return matchesSearch && matchesStatus;
  });

  renderBatches(filtered);
}

function filterBatches(type) {
  const select = document.getElementById('filter-batch-status');
  if (type === 'expiring') select.value = 'WARNING';
  if (type === 'expired') select.value = 'EXPIRED';
  filterBatchesUI();
}

async function handleCreateBatch(event) {
  event.preventDefault();

  const payload = {
    medicineId: parseInt(document.getElementById('batch-medicine-select').value),
    lotNumber: document.getElementById('batch-lot-number').value.trim(),
    manufactureDate: document.getElementById('batch-mfg-date').value || null,
    expiryDate: document.getElementById('batch-exp-date').value,
    quantity: parseInt(document.getElementById('batch-qty').value),
    notes: document.getElementById('batch-notes').value.trim()
  };

  try {
    const response = await fetch('/api/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'Error al registrar lote.');
    }

    showToast('¡Lote de fármacos registrado exitosamente!', 'success');
    document.getElementById('new-batch-form').reset();
    toggleForm('batch-form-container');
    await refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function toggleBatchQuarantine(batchId, currentStatus) {
  const newStatus = currentStatus === 'QUARANTINE' ? 'AVAILABLE' : 'QUARANTINE';
  try {
    const response = await fetch(`/api/batches/${batchId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });

    if (!response.ok) throw new Error('Error al actualizar estado del lote.');

    showToast(`Lote puesto en ${newStatus === 'QUARANTINE' ? 'Cuarentena' : 'Disponible'}.`, 'warning');
    await refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ==========================================
// 5. GESTIÓN DE PACIENTES / CLIENTES
// ==========================================
function renderCustomers() {
  const tbody = document.querySelector('#customers-table tbody');
  tbody.innerHTML = '';

  if (state.customers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No hay pacientes registrados.</td></tr>';
    return;
  }

  state.customers.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong><code>${c.documentNumber}</code></strong></td>
      <td><strong>${c.name}</strong></td>
      <td><span class="badge badge-prescription">${c.insuranceProvider}</span></td>
      <td>${c.phone || '-'}</td>
      <td><small>${c.allergies || 'Sin registro'}</small></td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="selectCustomerForSale(${c.id})">
          <i class="fa-solid fa-cart-shopping"></i> POS
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function selectCustomerForSale(customerId) {
  switchTab('newsale');
  document.getElementById('sale-customer-select').value = customerId;
}

async function handleCreateCustomer(event) {
  event.preventDefault();

  const payload = {
    name: document.getElementById('cust-name').value.trim(),
    documentNumber: document.getElementById('cust-doc').value.trim(),
    insuranceProvider: document.getElementById('cust-insurance').value,
    phone: document.getElementById('cust-phone').value.trim(),
    email: document.getElementById('cust-email').value.trim(),
    allergies: document.getElementById('cust-allergies').value.trim()
  };

  try {
    const response = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'Error al registrar paciente.');
    }

    showToast('¡Paciente registrado con éxito!', 'success');
    document.getElementById('new-customer-form').reset();
    toggleForm('customer-form-container');
    await refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ==========================================
// 6. DISPENSACIÓN / TERMINAL POS
// ==========================================
function populateSelects() {
  // Select Pacientes
  const customerSelect = document.getElementById('sale-customer-select');
  const prevCustVal = customerSelect.value;
  customerSelect.innerHTML = '<option value="" disabled selected>Elige un paciente...</option>';
  state.customers.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.innerText = `${c.name} (DNI: ${c.documentNumber} | ${c.insuranceProvider})`;
    customerSelect.appendChild(opt);
  });
  if (prevCustVal) customerSelect.value = prevCustVal;

  // Select Medicamentos (POS)
  const medSelect = document.getElementById('sale-medicine-select');
  medSelect.innerHTML = '<option value="" disabled selected>Elige un medicamento...</option>';
  state.medicines.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.innerText = `${m.name} - S/ ${parseFloat(m.price).toFixed(2)} (Stock no vencido: ${m.totalStock})`;
    medSelect.appendChild(opt);
  });

  // Select Medicamentos para Lote
  const batchMedSelect = document.getElementById('batch-medicine-select');
  batchMedSelect.innerHTML = '<option value="" disabled selected>Selecciona medicamento...</option>';
  state.medicines.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.innerText = `${m.name} (${m.presentation})`;
    batchMedSelect.appendChild(opt);
  });
}

function handleMedicineSelectionChange() {
  const medId = parseInt(document.getElementById('sale-medicine-select').value);
  const med = state.medicines.find(m => m.id === medId);
  const indicator = document.getElementById('medicine-stock-indicator');
  const alertBanner = document.getElementById('prescription-alert-banner');

  if (!med) return;

  indicator.innerHTML = `Stock total disponible: <strong>${med.totalStock} unidades</strong> vigentes | Lab: <em>${med.laboratory}</em>`;

  if (med.requiresPrescription) {
    alertBanner.classList.remove('hidden');
  } else {
    alertBanner.classList.add('hidden');
  }
}

function addItemToCart() {
  const medId = parseInt(document.getElementById('sale-medicine-select').value);
  const quantity = parseInt(document.getElementById('sale-quantity').value);

  if (!medId) {
    showToast('Selecciona un medicamento para añadir.', 'warning');
    return;
  }

  const med = state.medicines.find(m => m.id === medId);
  if (!med) return;

  if (quantity <= 0 || isNaN(quantity)) {
    showToast('Ingresa una cantidad válida mayor a 0.', 'warning');
    return;
  }

  // Verificar en carrito existente
  const existingItemIndex = state.cart.findIndex(i => i.medicineId === medId);
  const currentInCart = existingItemIndex > -1 ? state.cart[existingItemIndex].quantity : 0;

  if (currentInCart + quantity > med.totalStock) {
    showToast(`Stock insuficiente para "${med.name}". Disponible vigente: ${med.totalStock}.`, 'error');
    return;
  }

  if (existingItemIndex > -1) {
    state.cart[existingItemIndex].quantity += quantity;
  } else {
    state.cart.push({
      medicineId: med.id,
      name: med.name,
      presentation: med.presentation,
      price: parseFloat(med.price),
      quantity: quantity,
      maxStock: med.totalStock,
      requiresPrescription: med.requiresPrescription
    });
  }

  // Si requiere receta, enfocar campos de receta
  if (med.requiresPrescription) {
    document.getElementById('sale-doctor-name').focus();
  }

  renderCart();
  document.getElementById('sale-quantity').value = 1;
}

function renderCart() {
  const tbody = document.querySelector('#cart-table tbody');
  tbody.innerHTML = '';

  if (state.cart.length === 0) {
    tbody.innerHTML = '<tr id="empty-cart-message"><td colspan="5" class="text-center py-4 text-muted">No hay medicamentos en la orden.</td></tr>';
    document.getElementById('cart-subtotal').innerText = 'S/ 0.00';
    document.getElementById('cart-tax').innerText = 'S/ 0.00';
    document.getElementById('cart-grand-total').innerText = 'S/ 0.00';
    document.getElementById('btn-process-checkout').disabled = true;
    return;
  }

  let totalAmount = 0;

  state.cart.forEach((item, index) => {
    const subtotal = item.quantity * item.price;
    totalAmount += subtotal;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <strong>${item.name}</strong>
        ${item.requiresPrescription ? '<span class="badge badge-prescription ms-1">Rx</span>' : ''}
      </td>
      <td>S/ ${item.price.toFixed(2)}</td>
      <td>${item.quantity}</td>
      <td><strong>S/ ${subtotal.toFixed(2)}</strong></td>
      <td>
        <button class="btn-clear-cart" onclick="removeFromCart(${index})">&times;</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  const subtotalWithoutTax = totalAmount / 1.18;
  const tax = totalAmount - subtotalWithoutTax;

  document.getElementById('cart-subtotal').innerText = `S/ ${subtotalWithoutTax.toFixed(2)}`;
  document.getElementById('cart-tax').innerText = `S/ ${tax.toFixed(2)}`;
  document.getElementById('cart-grand-total').innerText = `S/ ${totalAmount.toFixed(2)}`;
  document.getElementById('btn-process-checkout').disabled = false;
}

function removeFromCart(index) {
  state.cart.splice(index, 1);
  renderCart();
}

function clearCart() {
  state.cart = [];
  renderCart();
}

async function submitCheckout() {
  const customerId = parseInt(document.getElementById('sale-customer-select').value);
  if (!customerId) {
    showToast('Selecciona un paciente para la orden.', 'warning');
    return;
  }

  if (state.cart.length === 0) {
    showToast('El carrito de dispensación está vacío.', 'warning');
    return;
  }

  // Verificar si hay fármacos que requieren receta médica
  const hasPrescriptionMed = state.cart.some(i => i.requiresPrescription);
  const doctorName = document.getElementById('sale-doctor-name').value.trim();
  const doctorLicense = document.getElementById('sale-doctor-license').value.trim();

  if (hasPrescriptionMed && !doctorName) {
    showToast('Debe ingresar el nombre del médico tratante para dispensar fármacos con receta médica.', 'error');
    document.getElementById('sale-doctor-name').focus();
    return;
  }

  const payload = {
    customerId,
    paymentMethod: document.getElementById('sale-payment-method').value,
    prescriptionDoctor: doctorName || null,
    prescriptionLicense: doctorLicense || null,
    items: state.cart.map(i => ({
      medicineId: i.medicineId,
      quantity: i.quantity
    }))
  };

  try {
    const btn = document.getElementById('btn-process-checkout');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Procesando FEFO & Facturación...';

    const response = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'Error al procesar la venta.');
    }

    const saleResult = await response.json();
    showToast(`¡Venta ${saleResult.receiptNumber} emitida con éxito!`, 'success');

    clearCart();
    document.getElementById('sale-doctor-name').value = '';
    document.getElementById('sale-doctor-license').value = '';
    
    await refreshData();
    openSaleModal(saleResult.id);

  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    const btn = document.getElementById('btn-process-checkout');
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-file-invoice"></i> Emitir Boleta & Despachar';
  }
}

// ==========================================
// 7. HISTORIAL DE VENTAS & MODAL BOLETA
// ==========================================
function renderSalesHistory() {
  const tbody = document.querySelector('#sales-history-table tbody');
  tbody.innerHTML = '';

  if (state.sales.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-muted">No hay boletas registradas.</td></tr>';
    return;
  }

  state.sales.forEach(s => {
    const dateStr = new Date(s.saleDate).toLocaleString('es-PE');
    const isCancelled = s.status === 'CANCELLED';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong><code>${s.receiptNumber}</code></strong></td>
      <td>${dateStr}</td>
      <td><strong>${s.customer ? s.customer.name : 'Particular'}</strong></td>
      <td><span class="badge badge-otc">${s.customer ? s.customer.insuranceProvider : '-'}</span></td>
      <td>${s.prescriptionDoctor ? '<small><i class="fa-solid fa-user-doctor text-indigo"></i> ' + s.prescriptionDoctor + '</small>' : '<span class="text-muted">N/A</span>'}</td>
      <td><small>${s.paymentMethod}</small></td>
      <td><strong>S/ ${parseFloat(s.totalAmount).toFixed(2)}</strong></td>
      <td><span class="status-chip ${isCancelled ? 'cancelled' : 'completed'}">${s.status}</span></td>
      <td>
        <button class="btn btn-sm btn-glass" title="Ver Boleta" onclick="openSaleModal(${s.id})">
          <i class="fa-solid fa-eye text-indigo"></i>
        </button>
        ${!isCancelled ? `<button class="btn btn-sm btn-secondary ms-1" title="Anular Boleta y Reintegrar Lotes" onclick="handleCancelSale(${s.id}, '${s.receiptNumber}')"><i class="fa-solid fa-ban text-rose"></i></button>` : ''}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function openSaleModal(saleId) {
  try {
    const response = await fetch(`/api/sales/${saleId}`);
    if (!response.ok) throw new Error('No se pudo cargar la boleta.');
    const sale = await response.json();

    const dateStr = new Date(sale.saleDate).toLocaleString('es-PE');

    let detailsRows = '';
    (sale.details || []).forEach(d => {
      detailsRows += `
        <tr>
          <td>
            <strong>${d.medicine ? d.medicine.name : 'Fármaco'}</strong><br>
            <small class="text-muted">Lote: <code>${d.batch ? d.batch.lotNumber : '-'}</code> | Vence: ${d.batch ? d.batch.expiryDate : '-'}</small>
          </td>
          <td>${d.quantity}</td>
          <td>S/ ${parseFloat(d.unitPrice).toFixed(2)}</td>
          <td><strong>S/ ${parseFloat(d.subtotal).toFixed(2)}</strong></td>
        </tr>
      `;
    });

    const modalBody = document.getElementById('modal-sale-body');
    modalBody.innerHTML = `
      <div class="receipt-header">
        <h3>FARMACARE PRO</h3>
        <p>RUC: 20458963211 | Jr. San Martín 450, Lima</p>
        <p><strong>BOLETA ELECTRÓNICA: ${sale.receiptNumber}</strong></p>
        <p><small>Fecha: ${dateStr}</small></p>
      </div>

      <div class="receipt-info-grid">
        <div><strong>Paciente:</strong> ${sale.customer ? sale.customer.name : 'Particular'}</div>
        <div><strong>DNI / Doc:</strong> ${sale.customer ? sale.customer.documentNumber : '-'}</div>
        <div><strong>Seguro:</strong> ${sale.customer ? sale.customer.insuranceProvider : 'Particular'}</div>
        <div><strong>Pago:</strong> ${sale.paymentMethod}</div>
        ${sale.prescriptionDoctor ? `<div style="grid-column: 1/-1;"><strong>Médico:</strong> ${sale.prescriptionDoctor} ${sale.prescriptionLicense ? '(Lic: ' + sale.prescriptionLicense + ')' : ''}</div>` : ''}
      </div>

      <table class="receipt-items-table">
        <thead>
          <tr>
            <th>Fármaco / Trazabilidad</th>
            <th>Cant.</th>
            <th>P.Unit</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${detailsRows}
        </tbody>
      </table>

      <div class="receipt-totals-box">
        <div><span>Op. Gravada (Subtotal):</span> <strong>S/ ${parseFloat(sale.subtotal).toFixed(2)}</strong></div>
        <div><span>I.G.V. (18%):</span> <strong>S/ ${parseFloat(sale.tax).toFixed(2)}</strong></div>
        <div class="receipt-grand-total"><span>TOTAL:</span> S/ ${parseFloat(sale.totalAmount).toFixed(2)}</div>
      </div>
    `;

    document.getElementById('sale-detail-modal').classList.remove('hidden');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}

async function handleCancelSale(saleId, receiptNumber) {
  if (!confirm(`¿Estás seguro de anular la boleta ${receiptNumber}? El stock se reintegrará automáticamente a los lotes originales.`)) {
    return;
  }

  try {
    const response = await fetch(`/api/sales/${saleId}/cancel`, { method: 'PUT' });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'Error al anular la venta.');
    }

    showToast(`Venta ${receiptNumber} anulada y lotes reintegrados.`, 'success');
    await refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ==========================================
// 8. NOTIFICACIÓN TOAST
// ==========================================
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.className = `toast ${type}`;
  toast.innerText = message;
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 4000);
}

import Swal from 'sweetalert2';

export function showSuccessAlert(message, title = 'Success') {
  return Swal.fire({
    icon: 'success',
    title,
    text: String(message || ''),
    confirmButtonColor: '#542B4B',
    confirmButtonText: 'OK',
    timer: 3200,
    timerProgressBar: true,
    customClass: {
      popup: 'evijay-swal-popup',
      confirmButton: 'evijay-swal-confirm'
    }
  });
}

export function showErrorAlert(message, title = 'Notice') {
  return Swal.fire({
    icon: 'error',
    title,
    text: String(message || ''),
    confirmButtonColor: '#542B4B',
    confirmButtonText: 'OK',
    customClass: {
      popup: 'evijay-swal-popup',
      confirmButton: 'evijay-swal-confirm'
    }
  });
}

export function showInfoAlert(message, title = 'Info') {
  return Swal.fire({
    icon: 'info',
    title,
    text: String(message || ''),
    confirmButtonColor: '#542B4B',
    confirmButtonText: 'OK',
    timer: 3500,
    timerProgressBar: true,
    customClass: {
      popup: 'evijay-swal-popup',
      confirmButton: 'evijay-swal-confirm'
    }
  });
}

export async function promptReasonAlert({ title = 'Enter Reason', text = '', placeholder = 'Enter reason...' } = {}) {
  const result = await Swal.fire({
    icon: 'warning',
    title,
    text,
    input: 'text',
    inputPlaceholder: placeholder,
    showCancelButton: true,
    confirmButtonColor: '#DC2626',
    cancelButtonColor: '#64748B',
    confirmButtonText: 'Confirm',
    cancelButtonText: 'Cancel',
    inputValidator: (val) => (!String(val || '').trim() ? 'Please enter a reason' : undefined),
    customClass: {
      popup: 'evijay-swal-popup',
      confirmButton: 'evijay-swal-confirm'
    }
  });
  return result.isConfirmed ? String(result.value || '').trim() : null;
}

export function showScanningAlert(title = 'Scanning Number Plate...', text = 'Detecting vehicle number from uploaded photo...') {
  return Swal.fire({
    title,
    text,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => {
      Swal.showLoading();
    },
    customClass: {
      popup: 'evijay-swal-popup'
    }
  });
}

export function showPlateScanResult(plate) {
  if (plate) {
    return Swal.fire({
      icon: 'success',
      title: 'Vehicle Number Detected!',
      text: `Detected Vehicle Number: ${plate}`,
      confirmButtonColor: '#542B4B',
      confirmButtonText: 'OK',
      timer: 2400,
      timerProgressBar: true,
      customClass: {
        popup: 'evijay-swal-popup',
        confirmButton: 'evijay-swal-confirm'
      }
    });
  }
  return Swal.fire({
    icon: 'warning',
    title: 'Number Plate Not Detected',
    text: 'Could not read vehicle number clearly. Please upload a clearer front or back plate photo.',
    confirmButtonColor: '#542B4B',
    confirmButtonText: 'OK',
    customClass: {
      popup: 'evijay-swal-popup',
      confirmButton: 'evijay-swal-confirm'
    }
  });
}

export function startSweetAlertBannerBridge() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return () => {};
  }

  let lastKey = '';
  let lastShownAt = 0;

  const inspectBannerElement = (el) => {
    if (!el || el.nodeType !== 1) return;
    if (el.getAttribute('data-static-banner') === '1') return;

    const isError = el.classList.contains('alert-error');
    const isSuccess = el.classList.contains('alert-success');
    const isTheme = el.classList.contains('alert-theme');
    if (!isError && !isSuccess && !isTheme) return;

    const text = String(el.textContent || '').trim();
    if (!text) return;

    const key = `${isError ? 'err' : isSuccess ? 'ok' : 'info'}:${text}`;
    const now = Date.now();
    if (el.dataset.swalShown === key) return;
    if (key === lastKey && now - lastShownAt < 900) return;

    el.dataset.swalShown = key;
    lastKey = key;
    lastShownAt = now;

    if (isError) {
      showErrorAlert(text, 'Error');
    } else if (isSuccess) {
      showSuccessAlert(text, 'Success');
    } else {
      showInfoAlert(text, 'Notification');
    }
  };

  const scanNode = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (node.classList?.contains('alert-banner')) {
      inspectBannerElement(node);
    }
    const nested = node.querySelectorAll?.('.alert-banner');
    if (nested?.length) {
      nested.forEach(inspectBannerElement);
    }
  };

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach(scanNode);
      } else if (m.type === 'characterData' || m.type === 'attributes') {
        const banner = m.target?.nodeType === 1
          ? m.target.closest?.('.alert-banner')
          : m.target?.parentElement?.closest?.('.alert-banner');
        if (banner) inspectBannerElement(banner);
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class']
  });

  return () => observer.disconnect();
}

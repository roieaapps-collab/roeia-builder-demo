// زر تصدير Node وشريط حالة الترخيص في المحرر.
// وحدة مستقلة تُحمَّل بعد editor.js وتقرأ إعداداتها من window.ROEIA_BUILDER.

export function licenseBannerState(license) {
  if (!license || typeof license !== 'object') return null;
  if (license.state === 'trial') {
    const days = typeof license.daysLeft === 'number' ? license.daysLeft : null;
    return {
      kind: 'trial',
      text: days === null
        ? 'أنت في الفترة التجريبية بكامل المزايا'
        : `أنت في الفترة التجريبية بكامل المزايا — المتبقي ${days} يوم`,
      action: 'فعّل ترخيصك',
    };
  }
  if (license.state === 'readonly' || license.canEdit === false) {
    return {
      kind: 'readonly',
      text: license.message || 'المحرر الآن للعرض فقط حتى تفعيل ترخيص صالح. موقعك للزوار يعمل كالمعتاد.',
      action: 'تفعيل الترخيص',
    };
  }
  if (license.state === 'licensed') {
    const days = typeof license.daysLeft === 'number' ? license.daysLeft : null;
    if (days !== null && days <= 14) {
      return { kind: 'expiring', text: `ترخيصك ينتهي خلال ${days} يوم، جدّده حتى لا يتوقف النشر`, action: 'تجديد الترخيص' };
    }
  }
  return null;
}

export function exportButtonState(license) {
  if (!license || typeof license !== 'object') {
    return { enabled: false, label: 'تصدير Node', hint: 'حالة الترخيص غير معروفة' };
  }
  if (license.canExportNode) {
    return { enabled: true, label: 'تصدير Node', hint: 'تنزيل مشروع Next.js' };
  }
  if (license.canEdit === false) {
    return { enabled: false, label: 'تصدير Node', hint: 'فعّل ترخيص Pro أولاً' };
  }
  return { enabled: false, label: 'تصدير Node (Pro)', hint: 'متاح في إصدار Pro' };
}

function initExportUi() {
  const config = window.ROEIA_BUILDER || {};
  const license = config.license || null;

  const banner = licenseBannerState(license);
  if (banner) {
    const bar = document.createElement('div');
    bar.setAttribute('role', 'status');
    bar.style.cssText = [
      'position:fixed', 'top:0', 'inset-inline:0', 'z-index:9998',
      'display:flex', 'gap:12px', 'align-items:center', 'justify-content:center',
      'padding:9px 16px', 'font-size:13px', 'font-weight:600',
      'font-family:inherit',
      banner.kind === 'readonly'
        ? 'background:#FDF0EF;color:#B42318;border-bottom:1px solid #F6D2CE'
        : 'background:#FFF4E0;color:#8A5A00;border-bottom:1px solid #F3DFB8',
    ].join(';');
    const text = document.createElement('span');
    text.textContent = banner.text;
    bar.appendChild(text);
    if (config.licenseUrl) {
      const link = document.createElement('a');
      link.href = config.licenseUrl;
      link.textContent = banner.action;
      link.style.cssText = 'color:inherit;text-decoration:underline;font-weight:800';
      bar.appendChild(link);
    }
    document.body.appendChild(bar);
    document.body.style.paddingTop = '40px';
  }

  const state = exportButtonState(license);
  const button = document.createElement('a');
  button.textContent = state.label;
  button.title = state.hint;
  button.style.cssText = [
    'position:fixed', 'bottom:18px', 'inset-inline-start:18px', 'z-index:9998',
    'display:inline-block', 'padding:10px 18px', 'border-radius:12px',
    'font-size:13px', 'font-weight:700', 'font-family:inherit',
    'text-decoration:none', 'box-shadow:0 6px 18px rgba(11,31,74,.18)',
    state.enabled ? 'background:#0B1F4A;color:#fff;cursor:pointer' : 'background:#EEF1F8;color:#5B6B8C;cursor:not-allowed',
  ].join(';');
  if (state.enabled && config.nodeExportUrl) {
    button.href = config.nodeExportUrl;
  } else if (config.licenseUrl) {
    button.href = config.licenseUrl;
  }
  button.setAttribute('aria-disabled', state.enabled ? 'false' : 'true');
  document.body.appendChild(button);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExportUi);
  } else {
    initExportUi();
  }
}

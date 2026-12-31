export {};

function getPageAb() {
  return window.pmAdsAb || window.pmHomeAb;
}
function getLeadPageMeta() {
  const pageRoot = document.querySelector('[data-lead-page]') as HTMLElement | null;
  return {
    formSource: pageRoot?.dataset.leadSource || 'homepage-contact-form',
    thankYou: form?.dataset.thankYou || pageRoot?.dataset.thankYou || '/thank-you',
  };
}

const form = document.getElementById('preview-contact-form') as HTMLFormElement | null;
const status = document.getElementById('preview-form-status');
const submitBtn = document.getElementById('preview-contact-submit') as HTMLButtonElement | null;
const submitLabel = document.getElementById('preview-contact-submit-label');

const fields = {
  name: {
    input: document.getElementById('preview-name') as HTMLInputElement | null,
    error: document.getElementById('preview-name-error'),
    message: form?.dataset.nameError || '',
  },
  phone: {
    input: document.getElementById('preview-phone') as HTMLInputElement | null,
    error: document.getElementById('preview-phone-error'),
    message: form?.dataset.phoneError || '',
  },
  vertical: {
    input: document.getElementById('preview-vertical') as HTMLInputElement | null,
    error: document.getElementById('preview-vertical-error'),
    message: form?.dataset.verticalError || '',
  },
  privacy: {
    input: document.getElementById('preview-privacy') as HTMLInputElement | null,
    error: document.getElementById('preview-privacy-error'),
    message: form?.dataset.privacyError || '',
  },
};

const setFieldError = (key: keyof typeof fields, show: boolean) => {
  const field = fields[key];
  if (!field.input || !field.error) return;
  field.input.classList.toggle('contact-input--error', show);
  field.input.setAttribute('aria-invalid', show ? 'true' : 'false');
  field.error.textContent = show ? field.message : '';
  field.error.classList.toggle('hidden', !show);
};

const validate = () => {
  let valid = true;
  if (!fields.name.input?.value.trim()) {
    setFieldError('name', true);
    valid = false;
  } else setFieldError('name', false);

  const phone = fields.phone.input?.value.trim() ?? '';
  if (!phone || !/^[0-9\-+() ]{9,15}$/.test(phone)) {
    setFieldError('phone', true);
    valid = false;
  } else setFieldError('phone', false);

  if (!fields.vertical.input?.value.trim()) {
    setFieldError('vertical', true);
    valid = false;
  } else setFieldError('vertical', false);

  if (!fields.privacy.input?.checked) {
    setFieldError('privacy', true);
    valid = false;
  } else setFieldError('privacy', false);

  return valid;
};

Object.values(fields).forEach((field) => {
  field.input?.addEventListener('blur', validate);
  field.input?.addEventListener('input', () => {
    if (field.input?.getAttribute('aria-invalid') === 'true') validate();
  });
  field.input?.addEventListener('change', () => {
    if (field.input?.getAttribute('aria-invalid') === 'true') validate();
  });
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  status?.classList.add('hidden');
  if (!validate()) {
    const firstInvalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalid?.focus();
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  // Read the label before it changes to "sending", so the lead records the real button text.
  const pressedLabel = submitLabel?.textContent || submitBtn?.textContent || '';
  if (submitLabel) submitLabel.textContent = form.dataset.sending || '';

  const meta = getLeadPageMeta();
  const thankYou = meta.thankYou;
  const ab = getPageAb();
  const attr =
    typeof window.pmGetLeadAttribution === 'function'
      ? window.pmGetLeadAttribution()
      : { utm: {}, landingUrl: window.location.href, referrer: document.referrer || '' };
  const payload = {
    name: fields.name.input?.value.trim(),
    phone: fields.phone.input?.value.trim(),
    email: '',
    vertical: fields.vertical.input?.value.trim() || '',
    verticalLabel: fields.vertical.input?.value.trim() || '',
    pageUrl: window.location.href,
    landingUrl: attr.landingUrl,
    utm: attr.utm,
    source: meta.formSource,
    formType: 'inline_form',
    ctaLabel:
      (typeof ab?.getCtaLabel === 'function' && ab.getCtaLabel('simple')) ||
      pressedLabel.replace(/\s+/g, ' ').trim().slice(0, 160) ||
      '',
    referrer: attr.referrer || document.referrer || '',
    language: navigator.language,
    locale: form.dataset.locale || 'he',
    device: typeof window.pmDeviceClass === 'function' ? window.pmDeviceClass() : 'Desk',
  };

  try {
    ab?.setLeadSource?.('simple');
    await ab?.trackConversion?.('simple');
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean };
    if (!res.ok || !data.ok) throw new Error('submit failed');
    window.location.href = thankYou;
  } catch {
    if (status) {
      status.textContent = form.dataset.genericError || '';
      status.classList.remove('hidden');
      status.setAttribute('role', 'alert');
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    if (submitLabel && ab) {
      const id = ab.getAssignments().bottom_copy;
      const copy = ab.findVariant('bottom_copy', id);
      submitLabel.textContent = copy?.submitLabel || form.dataset.submitLabel || '';
    } else if (submitLabel) {
      submitLabel.textContent = form.dataset.submitLabel || '';
    }
  }
});

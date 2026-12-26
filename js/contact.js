/* Ben Bomben — contact form. Checks the fields and sends the message through
   Web3Forms without leaving the page. The access key is in contact/index.html. */
{
  const form = document.querySelector('.contact-form');
  const fields = [...form.querySelectorAll('[required]')];
  const status = form.querySelector('.form-status');
  const button = form.querySelector('.send');
  form.noValidate = true; // the messages below replace the browser's own

  const check = field => {
    const { missing, wrong } = field.dataset;
    const empty = !field.value.trim();
    const problem = empty ? missing : field.validity.valid ? '' : wrong || missing;
    document.getElementById(field.id + '-error').textContent = problem;
    field.setAttribute('aria-invalid', Boolean(problem));
    return !problem;
  };
  // Once a field is marked, the mark goes away as soon as it is right
  for (const field of fields) field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') check(field);
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (button.disabled) return;
    status.textContent = '';
    const wrong = fields.filter(field => !check(field));
    if (wrong.length) return wrong[0].focus();

    const { website, ...message } = Object.fromEntries(new FormData(form));
    if (!message.access_key) {
      status.textContent = 'This form is not connected yet. Please try again later.';
      return;
    }
    message.subject = message.subject.trim() || `Message from ${message.name.trim()}`;

    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      if (!website) { // only robots fill this in, and they don't need to know it wasn't sent
        const reply = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(message),
        });
        if (!reply.ok) throw new Error(`Web3Forms answered ${reply.status}`);
      }
      form.reset();
      status.textContent = 'Thank you, your message has been sent.';
    } catch (error) {
      console.error(error);
      status.textContent = 'Your message could not be sent. Please try again.'; // what they typed stays
    }
    button.disabled = false;
  });
}

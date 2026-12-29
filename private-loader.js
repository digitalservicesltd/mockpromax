// Only read the data block of the selected pilot. Never execute imported HTML.
const pilotDigests = new Set([
  '16bec32df640fd40027935f2f3bc70e40e2c676933f1dc201089e64115bf7100',
  '9b931d20bb219a6b8c821b6f878144618b816d1c03f364cb65681ac208f4a166'
]);
async function readPilot(file) {
  if (!file || file.size > 2_000_000) throw Error('Select the original pilot file.');
  const source = await file.text();
  const match = source.match(/<script id="bank" type="application\/json">([\s\S]*?)<\/script>/);
  const raw = match ? match[1] : source.trim();
  if (!globalThis.crypto?.subtle) throw Error('Use a current browser on HTTPS, localhost or a local file.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
  if (!pilotDigests.has(hex)) throw Error('This file does not match the verified pilot. Choose the original Reasoning or Numerical Ability file.');
  return JSON.parse(raw);
}

function showImport() {
  frame('home');
  head.querySelector('nav').remove();
  main.innerHTML = `<div class="cap">DSSSB · TGT Mathematics</div>
    <h1 style="margin-top:6px">Practice desk</h1>
    <div class="grid">
      <section class="panel hero">
        <canvas width="800" height="620" aria-hidden="true"></canvas>
        <div><div class="cap">Part A &nbsp; / &nbsp; Section practice</div>
        <h1>Open your mock</h1><p>20 questions · 9 exam shifts</p></div>
        <div><input hidden type="file" id="pilot" accept=".html,.json">
        <button class="primary" id="pick">Choose private file &nbsp; →</button>
        <p id="feedback" role="status"></p></div>
      </section>
      <section class="panel"><h2>Private practice</h2>
        <p>Open your <b>Reasoning</b> or <b>Numerical Ability</b> mock. Your files stay on this device. Each subject has its own history.</p>
        <hr class="rule"><h3>Resuming an attempt?</h3>
        <p>Open the same file here in the same browser. The timer continues while away.</p>
        <small>Scores are stored locally. Cloud sync is not enabled.</small>
      </section>
    </div>`;
  graphic();
  const input = $('#pilot'), pick = $('#pick'), feedback = $('#feedback');
  pick.onclick = () => input.click();
  input.onchange = async () => {
    if (!input.files.length) return;
    pick.disabled = true;
    feedback.textContent = 'Checking file…';
    try {
      const bank = await readPilot(input.files[0]);
      catalog = bank.index;
      qs = bank.questions;
      openDesk();
    } catch (error) {
      feedback.textContent = error.message;
      input.value = '';
      pick.disabled = false;
    }
  };
}

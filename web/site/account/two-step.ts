// Setting up and turning off the authenticator app.
import { multiFactor, sendEmailVerification, TotpMultiFactorGenerator, type User } from 'firebase/auth';
import qrcode from 'qrcode-generator';
import { button, complaint, el, field, form, show } from './dialog.ts';

export const hasTwoStep = (user: User) => multiFactor(user).enrolledFactors.length > 0;

/** `done` is shown once the app has been added. */
export async function setUpTwoStep(user: User, done: () => void) {
  await user.reload();
  if (!user.emailVerified) {
    const says = complaint();
    show('Confirm your email first', [
      el('p', {}, `We have to know ${user.email} is yours before two-step sign-in can be turned on. Press the button, open the link in the email, then come back and try again.`),
      says.line,
      button('Send the email', async () => { await sendEmailVerification(user); says.line.textContent = 'Sent. Look in your spam folder if it does not arrive.'; }, says, 'go'),
    ]);
    return;
  }
  const session = await multiFactor(user).getSession();
  const secret = await TotpMultiFactorGenerator.generateSecret(session);
  const qr = qrcode(0, 'M');
  qr.addData(secret.generateQrCodeUrl(user.email ?? 'account', 'SHS Rail Map'));
  qr.make();
  const code = field('Then type the 6-digit code it shows', { inputMode: 'numeric', autocomplete: 'one-time-code' });
  form('Set up two-step sign-in', [
    el('p', {}, 'Scan this with an authenticator app, such as Google Authenticator or Microsoft Authenticator.'),
    el('img', { className: 'qr', src: qr.createDataURL(5), alt: 'Code to scan' }),
    el('p', { className: 'soft' }, 'Or type this into the app: ', el('code', {}, secret.secretKey)),
    code.row,
  ], 'Turn on', async () => {
    const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, code.input.value.trim());
    await multiFactor(user).enroll(assertion, 'Authenticator app');
    done();
  });
}

export async function turnOffTwoStep(user: User) {
  await multiFactor(user).unenroll(multiFactor(user).enrolledFactors[0]);
}

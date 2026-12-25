import { networkInterfaces } from 'node:os';

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const VIRTUAL = /^(docker|br-|veth|vmnet|vboxnet|vEthernet|utun|tun|tap|tailscale)/i;

/** This computer's address on the local network, or null when offline. */
export function lanAddress(interfaces = networkInterfaces()) {
  for (const [name, addresses] of Object.entries(interfaces)) {
    if (VIRTUAL.test(name)) continue;
    const found = addresses.find((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
    if (found) return found.address;
  }
  return null;
}

/**
 * The origin to put in the QR code. "localhost" on a phone means the phone, so
 * a poll opened on localhost is shared by this computer's network address.
 */
export function shareOrigin({ protocol, host, publicUrl, lan = lanAddress() }) {
  if (publicUrl) return publicUrl.replace(/\/+$/, '');
  const url = new URL(`${protocol}://${host}`);
  if (LOCAL.has(url.hostname) && lan) url.hostname = lan;
  return url.origin;
}

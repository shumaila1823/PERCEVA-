import React, { useEffect, useState } from 'react';
import { Copy, MapPin, MessageSquare, Phone, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { buildSmsHref, buildTelHref } from '../../lib/validation';
import { listContacts, removeContact, saveContact } from '../../services/firestoreService';
import { EmergencyContact } from '../../types/perceva';

export const EmergencyModule: React.FC = () => {
  const { announce } = useAccessibility();
  const { user } = useAuth();

  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [customMsg, setCustomMsg] = useState('I could use assistance right now. Please call me back when you see this.');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listContacts(user?.uid || null)
      .then(setContacts)
      .catch(() => setError('Could not load saved contacts.'));
  }, [user]);

  const preparedMessage = coords
    ? `${customMsg} Approximate location: https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lon.toFixed(6)}`
    : customMsg;

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await saveContact(user?.uid || null, { name, relationship, phone, email });
      setContacts((prev) => [created, ...prev]);
      setName('');
      setRelationship('');
      setPhone('');
      setEmail('');
      announce('Emergency contact saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save contact.');
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError('Location services are not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        announce('Current location added to your prepared message.');
      },
      () => setError('Location permission was denied or unavailable.')
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Emergency Assistance</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Quick contacts &amp; message preparation</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Prepare a call or SMS message for trusted people. Messages are never sent automatically from PERCEVA; selecting Call or SMS opens your device&apos;s own phone or messaging app.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-400/40 bg-amber-950/40 p-4 flex items-start gap-3 text-sm text-amber-100">
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
        <p>
          PERCEVA is not an emergency-response service and does not monitor alerts or dispatch help. In an urgent emergency, dial your local emergency number directly using your phone app.
        </p>
      </div>

      <section className="perceva-surface rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Prepare Message</h3>
        <textarea
          rows={3}
          value={customMsg}
          onChange={(e) => setCustomMsg(e.target.value)}
          aria-label="Emergency message text"
          className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-4 py-3 text-base text-[#F7FAF8]"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleGetLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/28 text-[#A7F3C5] text-sm font-medium hover:bg-[#164B38] cursor-pointer min-h-[44px]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {coords ? 'Update Location Link' : 'Add Location Link (Optional)'}
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(preparedMessage);
                announce('Prepared message copied to clipboard.');
              } catch {
                announce('Could not copy message.', 'assertive');
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/22 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 cursor-pointer min-h-[44px]"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copy Message
          </button>
        </div>
        <p className="text-xs text-[#A6B1AB]">
          Location status: {coords ? `Included (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)})` : 'Not attached'} · Automatic messaging: Not configured (uses your phone app).
        </p>
      </section>

      <section className="perceva-surface rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Trusted Contacts</h3>

        <form onSubmit={(e) => void handleAddContact(e)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pb-4 border-b border-[#A7F3C5]/12">
          <input
            type="text"
            required
            placeholder="Full name"
            aria-label="Contact name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-sm text-[#F7FAF8] min-h-[44px]"
          />
          <input
            type="text"
            placeholder="Relationship (e.g., Sister)"
            aria-label="Relationship"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            className="rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-sm text-[#F7FAF8] min-h-[44px]"
          />
          <input
            type="tel"
            required
            placeholder="Phone number"
            aria-label="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-sm text-[#F7FAF8] min-h-[44px]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] cursor-pointer min-h-[44px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Contact
          </button>
        </form>

        {error && (
          <p role="alert" className="text-sm text-amber-200">
            {error}
          </p>
        )}

        {contacts.length === 0 ? (
          <p className="text-sm text-[#A6B1AB]">No emergency contacts added yet.</p>
        ) : (
          <ul className="divide-y divide-[#A7F3C5]/12">
            {contacts.map((c) => {
              const tel = buildTelHref(c.phone);
              const sms = buildSmsHref(c.phone, preparedMessage);
              return (
                <li key={c.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-[#F7FAF8]">{c.name}</p>
                    <p className="text-sm text-[#A6B1AB] tabular-nums">
                      {c.relationship ? `${c.relationship} · ` : ''}
                      {c.phone}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {tel && (
                      <a
                        href={tel}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] min-h-[40px]"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        Call
                      </a>
                    )}
                    {sms && (
                      <a
                        href={sms}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#A7F3C5]/30 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 min-h-[40px]"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        Open SMS
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void removeContact(user?.uid || null, c.id).then(() =>
                          setContacts((prev) => prev.filter((x) => x.id !== c.id))
                        )
                      }
                      aria-label={`Remove ${c.name}`}
                      className="p-2.5 rounded-xl border border-amber-400/30 text-amber-200 hover:bg-amber-950/50 cursor-pointer min-h-[40px]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

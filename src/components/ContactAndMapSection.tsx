/// <reference types="google.maps" />
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Smartphone,
} from 'lucide-react';
import {ClinicSiteConfig, normalizeWhatsappDigits} from '../data/clinicData';

const POKHARA_DEFAULT_COORDS = {lat: 28.2195, lng: 83.9865};
const POKHARA_SEARCH_BIAS = {center: POKHARA_DEFAULT_COORDS, radius: 15000};

interface LivePlaceData {
  displayName?: string | null;
  formattedAddress?: string | null;
  location?: {lat: number; lng: number};
  rating?: number | null;
  userRatingCount?: number | null;
  weekdayDescriptions?: string[];
  googleMapsURI?: string | null;
  nationalPhoneNumber?: string | null;
  reviews: {
    authorName: string;
    authorUri?: string;
    rating?: number;
    text?: string;
    relativeTime?: string;
  }[];
}

function useAdvancedMarkerRef() {
  const [marker, setMarker] = useState<google.maps.marker.AdvancedMarkerElement | null>(
    null
  );
  const refCallback = useCallback(
    (m: google.maps.marker.AdvancedMarkerElement | null) => {
      setMarker(m);
    },
    []
  );
  return [refCallback, marker] as const;
}

function ClinicMapInner({
  config,
  placeData,
  onPlaceLoaded,
}: {
  config: ClinicSiteConfig;
  placeData: LivePlaceData | null;
  onPlaceLoaded: (data: LivePlaceData) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const loadingStatus = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const lastFetchedKeyRef = useRef<string | null>(null);
  const onPlaceLoadedRef = useRef(onPlaceLoaded);

  useEffect(() => {
    onPlaceLoadedRef.current = onPlaceLoaded;
  }, [onPlaceLoaded]);

  useEffect(() => {
    if (
      loadingStatus === APILoadingStatus.AUTH_FAILURE ||
      loadingStatus === APILoadingStatus.FAILED
    ) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [loadingStatus]);

  useEffect(() => {
    if (!placesLib) return;
    const requestKey = 'dr-bikash-gurung-ent-rhinoplasty-clinic';
    if (lastFetchedKeyRef.current === requestKey) return;
    lastFetchedKeyRef.current = requestKey;

    let cancelled = false;

    const placeFields = [
      'displayName',
      'formattedAddress',
      'location',
      'rating',
      'userRatingCount',
      'regularOpeningHours',
      'googleMapsURI',
      'nationalPhoneNumber',
      'reviews',
    ];

    const searchQueries = [
      'Dr Bikash Gurung ENT and Rhinoplasty Clinic',
      'Dr Bikash Gurung ENT & Rhinoplasty Clinic Pokhara',
      'Padmashree Hospital New Road Pokhara',
    ];

    const runLookup = async () => {
      try {
        let matchedPlace: google.maps.places.Place | undefined;

        for (const textQuery of searchQueries) {
          const response = await placesLib.Place.searchByText({
            textQuery,
            locationBias: POKHARA_SEARCH_BIAS,
            language: 'en',
            region: 'NP',
            maxResultCount: 1,
            fields: placeFields,
          });
          if (response.places && response.places.length > 0) {
            matchedPlace = response.places[0];
            break;
          }
        }

        if (cancelled || !matchedPlace) return;

        const loc = matchedPlace.location
          ? {lat: matchedPlace.location.lat(), lng: matchedPlace.location.lng()}
          : undefined;

        const mappedReviews = (matchedPlace.reviews ?? [])
          .filter((rev: google.maps.places.Review) => Boolean(rev.text || rev.rating))
          .slice(0, 4)
          .map((rev: google.maps.places.Review) => ({
            authorName: rev.authorAttribution?.displayName ?? 'Verified Patient',
            authorUri: rev.authorAttribution?.uri ?? undefined,
            rating: rev.rating ?? undefined,
            text: rev.text ?? undefined,
            relativeTime: rev.relativePublishTimeDescription ?? undefined,
          }));

        onPlaceLoadedRef.current({
          displayName: matchedPlace.displayName ?? null,
          formattedAddress: matchedPlace.formattedAddress ?? null,
          location: loc,
          rating: matchedPlace.rating ?? null,
          userRatingCount: matchedPlace.userRatingCount ?? null,
          weekdayDescriptions:
            matchedPlace.regularOpeningHours?.weekdayDescriptions ?? [],
          googleMapsURI: matchedPlace.googleMapsURI ?? null,
          nationalPhoneNumber: matchedPlace.nationalPhoneNumber ?? null,
          reviews: mappedReviews,
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('QuotaExceededError') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    };

    void runLookup();

    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  const pinPosition = placeData?.location ?? POKHARA_DEFAULT_COORDS;

  useEffect(() => {
    if (map && placeData?.location) {
      map.setCenter(placeData.location);
      map.setZoom(17);
    }
  }, [map, placeData?.location]);

  return (
    <div className="relative w-full h-[360px] sm:h-[400px] rounded-2xl overflow-hidden border border-[#DFC388]/25 matte-forest-deep">
      <Map
        mapId="DEMO_MAP_ID"
        defaultCenter={POKHARA_DEFAULT_COORDS}
        defaultZoom={16}
        gestureHandling="cooperative"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{width: '100%', height: '100%'}}
      >
        <AdvancedMarker
          ref={markerRef}
          position={pinPosition}
          title={placeData?.displayName || config.contact.clinicName}
          onClick={() => setInfoOpen((prev) => !prev)}
        >
          <Pin
            background="#1C3B2B"
            borderColor="#B69149"
            glyphColor="#FAF7F0"
            scale={1.15}
          />
        </AdvancedMarker>

        {infoOpen && marker && (
          <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)} maxWidth={250}>
            <div className="p-1 text-[#10213A]">
              <p className="font-serif text-base font-semibold leading-snug">
                {placeData?.displayName || config.contact.clinicName}
              </p>
              <p className="mt-1 text-xs text-[#42546E]">
                {placeData?.formattedAddress || config.contact.address}
              </p>
              <a
                href={placeData?.googleMapsURI || config.contact.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1C3B2B] underline"
              >
                <span>Clinic map / directions</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  );
}

export function ContactAndMapSection({
  config,
  onConfigureWhatsapp,
}: {
  config: ClinicSiteConfig;
  onConfigureWhatsapp?: () => void;
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [placeData, setPlaceData] = useState<LivePlaceData | null>(null);

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [serviceChoice, setServiceChoice] = useState(
    config.services[0]?.title || 'Rhinoplasty'
  );
  const [preferredNote, setPreferredNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<{
    name: string;
    phone: string;
    service: string;
    note: string;
  } | null>(null);

  const cleanWhatsappDigits = normalizeWhatsappDigits(config.contact.whatsappNumber);

  const formatAppointmentMessage = (req: {
    name: string;
    phone: string;
    service: string;
    note: string;
  }) => {
    const lines = [
      'Hello Dr. Bikash Gurung Clinic, I would like to book an OPD appointment:',
      `Patient Name: ${req.name}`,
      `Phone / WhatsApp: ${req.phone}`,
      `Specialist Service: ${req.service}`,
    ];
    if (req.note) {
      lines.push(`Preferred Day / Note: ${req.note}`);
    }
    return lines.join('\n');
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = patientName.trim();
    const cleanedPhone = patientPhone.trim();
    const cleanedNote = preferredNote.trim();
    if (cleanedName.length < 2) {
      setFormError('Please enter the patient’s full name.');
      return;
    }
    if (!/^[+\d\s()-]{7,20}$/.test(cleanedPhone)) {
      setFormError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    const nextRequest = {
      name: cleanedName,
      phone: cleanedPhone,
      service: serviceChoice,
      note: cleanedNote,
    };
    setFormError(null);
    setCopiedMessage(false);
    setSubmittedRequest(nextRequest);
  };

  const activePhoneHref = placeData?.nationalPhoneNumber
    ? `tel:${placeData.nationalPhoneNumber.replace(/\s+/g, '')}`
    : config.contact.phoneHref;
  const activePhoneDisplay =
    placeData?.nationalPhoneNumber || config.contact.phoneDisplay;

  return (
    <section id="contact" className="py-14 sm:py-20 matte-forest">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            4. Contact &amp; Appointments
          </h2>
          <p className="mt-2.5 text-[15px] text-[#C4D0C8]">
            Contact for OPD appointments or view clinic map and directions in Pokhara.
          </p>
        </div>

        <div className="mt-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl matte-blue-card border border-[#DFC388]/20 p-6 sm:p-7 space-y-5">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
                  {config.contact.clinicName}
                </h3>
                <p className="mt-1.5 text-sm text-[#D5DDD7] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#DFC388] shrink-0 mt-0.5" />
                  <span>{config.contact.address}</span>
                </p>
              </div>

              <div className="pt-4 border-t border-[#F5F1E8]/12 space-y-3">
                <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#DFC388]">
                  Contact for OPD appointments
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={activePhoneHref}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call {activePhoneDisplay}</span>
                  </a>

                  {config.contact.secondaryPhoneDisplay && (
                    <a
                      href={config.contact.secondaryPhoneHref}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg matte-blue-deep border border-[#F5F1E8]/20 text-[#F5F1E8] text-xs font-medium hover:border-[#DFC388]/45 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{config.contact.secondaryPhoneDisplay}</span>
                    </a>
                  )}

                  {cleanWhatsappDigits && (
                    <a
                      href={`https://wa.me/${cleanWhatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp Appointment</span>
                    </a>
                  )}
                </div>

                {config.contact.email && (
                  <a
                    href={`mailto:${config.contact.email}`}
                    className="inline-flex items-center gap-2 text-xs font-medium text-[#DFC388] hover:underline pt-1 break-all"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span>{config.contact.email}</span>
                  </a>
                )}

                <p className="text-xs text-[#C4D0C8] flex items-start gap-2 pt-1">
                  <Clock className="w-3.5 h-3.5 text-[#DFC388] shrink-0 mt-0.5" />
                  <span>{config.contact.opdHours}</span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl matte-blue-card border border-[#DFC388]/20 p-6 sm:p-7">
              <h3 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
                OPD Appointment Request
              </h3>

              {submittedRequest ? (
                <div className="mt-4 rounded-xl matte-blue-deep border border-[#DFC388]/30 p-5 text-sm text-[#F5F1E8]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#DFC388] shrink-0 mt-0.5" />
                    <div className="w-full">
                      <p className="font-semibold text-[#F5F1E8]">
                        Appointment Request Received
                      </p>
                      <p className="mt-1 text-xs sm:text-[13px] text-[#E5DEC9] leading-relaxed">
                        Thank you, {submittedRequest.name}. Your appointment request has been received and you will be contacted as soon as possible.
                      </p>
                      <p className="mt-1.5 text-xs text-[#C4D0C8] leading-relaxed">
                        Service: {submittedRequest.service} · Contact:{' '}
                        {submittedRequest.phone}
                        {submittedRequest.note ? ` · Note: ${submittedRequest.note}` : ''}.
                      </p>

                      {!cleanWhatsappDigits && onConfigureWhatsapp && (
                        <div className="mt-3 rounded-lg border border-[#DFC388]/30 bg-[#142A1E]/70 px-3 py-2.5 text-xs text-[#E5DEC9]">
                          <p>
                            Clinic mobile number is not set yet. Add it in Admin Dashboard so SMS and WhatsApp pre-fill the clinic number automatically.
                          </p>
                          <button
                            type="button"
                            onClick={onConfigureWhatsapp}
                            className="mt-1.5 font-semibold text-[#DFC388] underline"
                          >
                            Add Clinic Number in Admin →
                          </button>
                        </div>
                      )}

                      <p className="mt-3.5 text-xs font-medium text-[#D5DDD7]">
                        Send your request directly via:
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        <a
                          href={
                            cleanWhatsappDigits
                              ? `sms:+${cleanWhatsappDigits}?body=${encodeURIComponent(
                                  formatAppointmentMessage(submittedRequest)
                                )}`
                              : `sms:?body=${encodeURIComponent(
                                  formatAppointmentMessage(submittedRequest)
                                )}`
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] transition-colors"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>SMS</span>
                        </a>

                        <a
                          href={
                            cleanWhatsappDigits
                              ? `https://wa.me/${cleanWhatsappDigits}?text=${encodeURIComponent(
                                  formatAppointmentMessage(submittedRequest)
                                )}`
                              : `https://wa.me/?text=${encodeURIComponent(
                                  formatAppointmentMessage(submittedRequest)
                                )}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        {config.contact.email && (
                          <a
                            href={`mailto:${config.contact.email}?subject=${encodeURIComponent(
                              `OPD Appointment Request — ${submittedRequest.service}`
                            )}&body=${encodeURIComponent(
                              formatAppointmentMessage(submittedRequest)
                            )}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              ?.writeText(formatAppointmentMessage(submittedRequest))
                              .then(() => {
                                setCopiedMessage(true);
                                window.setTimeout(() => setCopiedMessage(false), 2000);
                              })
                              .catch(() => {});
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg matte-forest border border-[#F5F1E8]/20 text-[#F5F1E8] text-xs font-medium hover:border-[#DFC388]/45"
                        >
                          {copiedMessage ? (
                            <Check className="w-3.5 h-3.5 text-[#DFC388]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedMessage ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedRequest(null);
                          setPatientName('');
                          setPatientPhone('');
                          setPreferredNote('');
                        }}
                        className="mt-3 block text-xs font-semibold text-[#DFC388] underline"
                      >
                        Prepare another request
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="mt-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="patient-name"
                      className="block text-xs font-medium text-[#D5DDD7] mb-1"
                    >
                      Patient Full Name
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 rounded-lg matte-blue-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="patient-phone"
                      className="block text-xs font-medium text-[#D5DDD7] mb-1"
                    >
                      Phone / WhatsApp Number
                    </label>
                    <input
                      id="patient-phone"
                      type="tel"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="e.g. +977 98XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-lg matte-blue-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="service-select"
                      className="block text-xs font-medium text-[#D5DDD7] mb-1"
                    >
                      Specialist Service
                    </label>
                    <select
                      id="service-select"
                      value={serviceChoice}
                      onChange={(e) => setServiceChoice(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg matte-blue-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8]"
                    >
                      {config.services.map((service) => (
                        <option key={service.id} value={service.title}>
                          {service.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="preferred-note"
                      className="block text-xs font-medium text-[#D5DDD7] mb-1"
                    >
                      Preferred Day (Optional)
                    </label>
                    <input
                      id="preferred-note"
                      type="text"
                      value={preferredNote}
                      onChange={(e) => setPreferredNote(e.target.value)}
                      placeholder="Preferred consultation day"
                      className="w-full px-3.5 py-2.5 rounded-lg matte-blue-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs text-amber-300" role="alert">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#DFC388] text-[#0F2117] text-sm font-semibold hover:bg-[#EBD29D] transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>Request Appointment</span>
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
                    Google Maps location
                  </h3>
                  <p className="text-xs text-[#C4D0C8]">
                    {placeData?.displayName
                      ? `${placeData.displayName} · ${placeData.formattedAddress || config.contact.address}`
                      : `Clinic map / directions · ${config.contact.address}`}
                  </p>
                </div>

                <a
                  href={placeData?.googleMapsURI || config.contact.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg matte-forest-deep border border-[#DFC388]/30 text-xs font-semibold text-[#DFC388] hover:border-[#DFC388]/60 whitespace-nowrap shrink-0"
                >
                  <span>Open Directions</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {apiKey ? (
                <APIProvider
                  apiKey={apiKey}
                  language="en"
                  region="NP"
                  libraries={['places', 'marker']}
                >
                  <ClinicMapInner
                    config={config}
                    placeData={placeData}
                    onPlaceLoaded={setPlaceData}
                  />
                </APIProvider>
              ) : (
                <div className="w-full h-[360px] sm:h-[400px] rounded-2xl overflow-hidden border border-[#DFC388]/25 matte-forest-deep">
                  <iframe
                    title={`${config.contact.clinicName} Map`}
                    src="https://maps.google.com/maps?q=Dr+Bikash+Gurung+ENT+and+Rhinoplasty+Clinic,+Padmashree+Hospital,+New+Road,+Pokhara,+Nepal&t=&z=16&ie=UTF8&iwloc=&output=embed"
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

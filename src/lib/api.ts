import type { DrinkCategory } from "@/lib/drink-categories";
import {
  clearAccountToken,
  getAccountToken,
  storeAccountToken,
} from "@/lib/account-auth";

export type Guest = {
  code: string;
  name: string;
  table?: string | null;
  rsvp_status?: "pending" | "yes" | "no";
};

export type GuestAdmin = Guest & {
  id: number;
  contact: string;
  party_size: number;
  created_at: string;
  checked_in_at?: string | null;
};

export type CheckinResult = {
  ok: boolean;
  on_list: boolean;
  name?: string | null;
  table?: string | null;
  party_size?: number | null;
  already_checked_in?: boolean;
  message: string;
};

export type PresentGuest = {
  name: string;
  table?: string | null;
  checked_in_at: string;
};

export type AttendanceStats = {
  total_guests: number;
  checked_in: number;
  remaining: number;
  recent: PresentGuest[];
  present_guests?: PresentGuest[];
};

export type CheckinRosterGuest = {
  name: string;
  table?: string | null;
  code: string;
  checked_in_at?: string | null;
};

export type CheckinRoster = {
  total_guests: number;
  checked_in: number;
  guests: CheckinRosterGuest[];
};

export type GalleryItem = { id: number; url: string; sort_order: number };

export type ProgramItem = {
  id: number;
  title: string;
  time: string;
  sort_order: number;
};

export type Drink = {
  id: number;
  name: string;
  category: DrinkCategory;
  quantity: number;
  active: boolean;
  sort_order: number;
  image_url?: string | null;
};

export type DrinkOrderStatus = "pending" | "delivered" | "cancelled";

export type DrinkOrder = {
  id: number;
  guest_name: string;
  guest_table?: string | null;
  drink_name: string;
  quantity: number;
  status: DrinkOrderStatus;
  created_at: string;
  delivered_at?: string | null;
};

export type EventInfo = { event_date: string };

export type InvitationEventType = "wedding" | "graduation" | "birthday";
export type InvitationTheme = "gold" | "rose" | "blue";

export type InvitationProgramItem = { title: string; time: string };
export type InvitationGalleryImage = {
  id: number;
  url: string;
  sort_order: number;
};

export type InvitationEvent = {
  event_type: InvitationEventType;
  title: string;
  hosts: string;
  event_date: string | null;
  event_time: string | null;
  venue: string | null;
  map_url: string | null;
  description: string | null;
  theme: InvitationTheme;
  hero_image: string | null;
  gallery: InvitationGalleryImage[];
  program: InvitationProgramItem[];
  gift_info: string | null;
  rsvp_enabled: boolean;
  slug: string;
};

export type InvitationEventInput = Omit<InvitationEvent, "slug" | "gallery">;

export type InvitationRsvp = {
  id: number;
  guest_name: string;
  attending: boolean;
  party_size: number;
  contact: string | null;
  message: string | null;
  created_at: string;
};

export type Account = {
  id: number;
  display_name: string;
  email: string;
};

export type AccountEvent = {
  slug: string;
  title: string;
  event_type: InvitationEventType;
  event_date: string | null;
};

type AccountAuthResponse = {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  account: Account;
};

export type ScreenMode = "live" | "photos" | "dance" | "brindes";

export type ScreenLiveSlide = { id: number; url: string; sort_order: number };

export type ScreenState = {
  mode: ScreenMode;
  active_media: { id: number; url: string; media_type: string } | null;
  live_slides: ScreenLiveSlide[];
};

export type ScreenToast =
  | { kind: "photo"; id: number; guest_name: string; url: string }
  | { kind: "message"; id: number; guest_name: string; message: string };

import { getAdminApiKey } from "@/lib/admin-auth";
import { apiUrl } from "@/lib/api-base";
import { isValidGuestCode, normalizeGuestCode } from "@/lib/guest-code";

function adminHeaders(): HeadersInit {
  const key = getAdminApiKey();
  return key ? { "X-Admin-Key": key } : {};
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = (await res.json()) as {
        detail?: string | { msg: string }[];
      };
      if (typeof body.detail === "string") detail = body.detail;
      else if (Array.isArray(body.detail) && body.detail[0]?.msg)
        detail = body.detail[0].msg;
    } catch {
      /* ignore */
    }
    throw new ApiError(detail, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function accountHeaders(): HeadersInit {
  const token = getAccountToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function invitationEditHeaders(editKey?: string): HeadersInit {
  return {
    ...accountHeaders(),
    ...(editKey ? { "X-Event-Edit-Key": editKey } : {}),
  };
}

async function saveAccountSession(res: Response): Promise<Account> {
  const session = await parseJson<AccountAuthResponse>(res);
  storeAccountToken(session.access_token);
  return session.account;
}

export async function registerAccount(input: {
  display_name: string;
  email: string;
  password: string;
}): Promise<Account> {
  const res = await fetch(apiUrl("/api/auth/register"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return saveAccountSession(res);
}

export async function loginAccount(input: {
  email: string;
  password: string;
}): Promise<Account> {
  const res = await fetch(apiUrl("/api/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return saveAccountSession(res);
}

export async function fetchCurrentAccount(): Promise<Account> {
  const res = await fetch(apiUrl("/api/auth/me"), {
    headers: accountHeaders(),
  });
  return parseJson<Account>(res);
}

export async function fetchAccountEvents(): Promise<AccountEvent[]> {
  const res = await fetch(apiUrl("/api/auth/events"), {
    headers: accountHeaders(),
  });
  return parseJson<AccountEvent[]>(res);
}

export async function logoutAccount(): Promise<void> {
  const res = await fetch(apiUrl("/api/auth/logout"), {
    method: "POST",
    headers: accountHeaders(),
  });
  await parseJson<void>(res);
  clearAccountToken();
}

export function mediaUrl(path: string) {
  if (path.startsWith("http")) return path;
  return apiUrl(path);
}

export async function fetchGuestByCode(
  code: string,
): Promise<Guest | undefined> {
  const normalized = normalizeGuestCode(code);
  if (!isValidGuestCode(normalized)) return undefined;
  const res = await fetch(apiUrl(`/api/guests/by-code/${normalized}`));
  if (res.status === 404) return undefined;
  return parseJson<Guest>(res);
}

export async function registerDoorCheckin(
  code: string,
): Promise<CheckinResult> {
  const normalized = normalizeGuestCode(code);
  const res = await fetch(apiUrl(`/api/checkin`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: normalized }),
  });
  return parseJson<CheckinResult>(res);
}

export async function unregisterDoorCheckin(
  code: string,
): Promise<CheckinResult> {
  const normalized = normalizeGuestCode(code);
  const res = await fetch(apiUrl(`/api/checkin/uncheck`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: normalized }),
  });
  return parseJson<CheckinResult>(res);
}

export async function fetchAttendanceStats(): Promise<AttendanceStats> {
  const res = await fetch(apiUrl(`/api/checkin/stats`));
  return parseJson<AttendanceStats>(res);
}

export async function fetchCheckinRoster(): Promise<CheckinRoster> {
  const res = await fetch(apiUrl(`/api/checkin/roster`));
  return parseJson<CheckinRoster>(res);
}

export async function verifyGuestCode(code: string): Promise<Guest> {
  const normalized = normalizeGuestCode(code);
  const res = await fetch(apiUrl(`/api/guests/verify`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: normalized }),
  });
  return parseJson<Guest>(res);
}

export async function submitRsvp(code: string, status: "yes" | "no") {
  const res = await fetch(apiUrl(`/api/rsvp`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, status }),
  });
  return parseJson<{ ok: boolean }>(res);
}

export async function ackPresent(code: string) {
  const res = await fetch(apiUrl(`/api/present/ack`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  return parseJson<{ ok: boolean }>(res);
}

export async function sendFelicitation(code: string, message: string) {
  const res = await fetch(apiUrl(`/api/felicitacoes`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, message }),
  });
  return parseJson<{ ok: boolean; id: number }>(res);
}

export async function uploadGuestPhoto(code: string, file: File) {
  const fd = new FormData();
  fd.append("code", code);
  fd.append("file", file);
  const res = await fetch(apiUrl(`/api/guest-photos`), {
    method: "POST",
    body: fd,
  });
  return parseJson<{ ok: boolean; id: number; url: string }>(res);
}

export async function fetchGallery(): Promise<GalleryItem[]> {
  const res = await fetch(apiUrl(`/api/gallery`));
  return parseJson<GalleryItem[]>(res);
}

export async function adminListGuests(): Promise<GuestAdmin[]> {
  const res = await fetch(apiUrl(`/api/admin/guests`), {
    headers: adminHeaders(),
  });
  return parseJson<GuestAdmin[]>(res);
}

export async function adminCreateGuest(
  name: string,
  contact: string,
  table?: string,
  partySize = 1,
) {
  const res = await fetch(apiUrl(`/api/admin/guests`), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify({
      name,
      contact,
      table: table || null,
      party_size: partySize,
    }),
  });
  return parseJson<GuestAdmin>(res);
}

export async function adminUpdateGuest(
  id: number,
  patch: {
    name?: string;
    contact?: string;
    table?: string | null;
    party_size?: number;
  },
) {
  const res = await fetch(apiUrl(`/api/admin/guests/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify(patch),
  });
  return parseJson<GuestAdmin>(res);
}

export async function adminDeleteGuest(id: number) {
  const res = await fetch(apiUrl(`/api/admin/guests/${id}`), {
    method: "DELETE",
    headers: adminHeaders(),
  });
  return parseJson<void>(res);
}

export async function adminUploadGallery(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(apiUrl(`/api/admin/gallery`), {
    method: "POST",
    headers: adminHeaders(),
    body: fd,
  });
  return parseJson<GalleryItem>(res);
}

export async function adminDeleteGalleryItem(id: number) {
  const res = await fetch(apiUrl(`/api/admin/gallery/${id}`), {
    method: "DELETE",
    headers: adminHeaders(),
  });
  return parseJson<void>(res);
}

export async function adminListFelicitacoes() {
  const res = await fetch(apiUrl(`/api/admin/felicitacoes`), {
    headers: adminHeaders(),
  });
  return parseJson<
    { id: number; guest_name: string; message: string; created_at: string }[]
  >(res);
}

export async function adminDeleteFelicitation(id: number) {
  const res = await fetch(apiUrl(`/api/admin/felicitacoes/${id}`), {
    method: "DELETE",
    headers: adminHeaders(),
  });
  return parseJson<void>(res);
}

export async function adminSetScreenMode(mode: ScreenMode) {
  const res = await fetch(apiUrl(`/api/admin/screen/mode/${mode}`), {
    method: "PATCH",
    headers: adminHeaders(),
  });
  return parseJson<ScreenState>(res);
}

export async function adminUploadLiveSlide(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(apiUrl(`/api/admin/screen/live-slides`), {
    method: "POST",
    headers: adminHeaders(),
    body: fd,
  });
  return parseJson<ScreenLiveSlide>(res);
}

export async function adminDeleteLiveSlide(id: number) {
  const res = await fetch(apiUrl(`/api/admin/screen/live-slides/${id}`), {
    method: "DELETE",
    headers: adminHeaders(),
  });
  return parseJson<void>(res);
}

export async function adminUploadScreenMedia(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(apiUrl(`/api/admin/screen/media`), {
    method: "POST",
    headers: adminHeaders(),
    body: fd,
  });
  return parseJson<{ id: number; url: string; media_type: string }>(res);
}

export async function fetchProgram(): Promise<ProgramItem[]> {
  const res = await fetch(apiUrl(`/api/program`));
  return parseJson<ProgramItem[]>(res);
}

export async function fetchDrinksCatalog(
  category?: DrinkCategory,
): Promise<Drink[]> {
  const q = category ? `?category=${encodeURIComponent(category)}` : "";
  const res = await fetch(apiUrl(`/api/drinks${q}`));
  return parseJson<Drink[]>(res);
}

export async function submitDrinkOrder(
  code: string,
  drinkId: number,
  quantity: number,
) {
  const normalized = normalizeGuestCode(code);
  const res = await fetch(apiUrl(`/api/drink-orders`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: normalized, drink_id: drinkId, quantity }),
  });
  return parseJson<DrinkOrder>(res);
}

export async function fetchStaffDrinkOrders(status?: DrinkOrderStatus) {
  const q = status ? `?status=${status}` : "";
  const res = await fetch(apiUrl(`/api/drink-orders/staff${q}`));
  return parseJson<DrinkOrder[]>(res);
}

export async function updateDrinkOrderStatus(
  orderId: number,
  status: DrinkOrderStatus,
) {
  const res = await fetch(apiUrl(`/api/drink-orders/${orderId}/status`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return parseJson<DrinkOrder>(res);
}

export async function adminListDrinks(): Promise<Drink[]> {
  const res = await fetch(apiUrl(`/api/admin/drinks`), {
    headers: adminHeaders(),
  });
  return parseJson<Drink[]>(res);
}

export async function adminCreateDrink(
  name: string,
  quantity: number,
  category: DrinkCategory,
  photo?: File,
) {
  const fd = new FormData();
  fd.append("name", name);
  fd.append("quantity", String(quantity));
  fd.append("category", category);
  if (photo) fd.append("file", photo);
  const res = await fetch(apiUrl(`/api/admin/drinks`), {
    method: "POST",
    headers: adminHeaders(),
    body: fd,
  });
  return parseJson<Drink>(res);
}

export async function adminUploadDrinkPhoto(id: number, photo: File) {
  const fd = new FormData();
  fd.append("file", photo);
  const res = await fetch(apiUrl(`/api/admin/drinks/${id}/photo`), {
    method: "POST",
    headers: adminHeaders(),
    body: fd,
  });
  return parseJson<Drink>(res);
}

export async function adminUpdateDrink(
  id: number,
  patch: {
    name?: string;
    category?: DrinkCategory;
    quantity?: number;
    active?: boolean;
  },
) {
  const res = await fetch(apiUrl(`/api/admin/drinks/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify(patch),
  });
  return parseJson<Drink>(res);
}

export async function adminDeleteDrink(id: number) {
  const res = await fetch(apiUrl(`/api/admin/drinks/${id}`), {
    method: "DELETE",
    headers: adminHeaders(),
  });
  return parseJson<void>(res);
}

export async function fetchEventInfo(): Promise<EventInfo> {
  const res = await fetch(apiUrl(`/api/event`));
  return parseJson<EventInfo>(res);
}

export async function createInvitation(input: InvitationEventInput) {
  const res = await fetch(apiUrl("/api/events"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...accountHeaders() },
    body: JSON.stringify(input),
  });
  return parseJson<InvitationEvent>(res);
}

export async function fetchInvitation(slug: string): Promise<InvitationEvent> {
  const res = await fetch(apiUrl(`/api/events/${encodeURIComponent(slug)}`));
  return parseJson<InvitationEvent>(res);
}

export async function updateInvitation(
  slug: string,
  editKey: string,
  patch: Partial<InvitationEventInput>,
): Promise<InvitationEvent> {
  const res = await fetch(apiUrl(`/api/events/${encodeURIComponent(slug)}`), {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...invitationEditHeaders(editKey),
    },
    body: JSON.stringify(patch),
  });
  return parseJson<InvitationEvent>(res);
}

export async function uploadInvitationImage(
  slug: string,
  editKey: string,
  file: File,
) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(
    apiUrl(`/api/events/${encodeURIComponent(slug)}/image`),
    {
      method: "POST",
      headers: invitationEditHeaders(editKey),
      body: fd,
    },
  );
  return parseJson<InvitationEvent>(res);
}

export async function uploadInvitationGalleryImage(
  slug: string,
  editKey: string,
  file: File,
): Promise<InvitationGalleryImage> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(
    apiUrl(`/api/events/${encodeURIComponent(slug)}/gallery`),
    {
      method: "POST",
      headers: invitationEditHeaders(editKey),
      body: fd,
    },
  );
  return parseJson<InvitationGalleryImage>(res);
}

export async function deleteInvitationGalleryImage(
  slug: string,
  editKey: string,
  imageId: number,
): Promise<void> {
  const res = await fetch(
    apiUrl(`/api/events/${encodeURIComponent(slug)}/gallery/${imageId}`),
    {
      method: "DELETE",
      headers: invitationEditHeaders(editKey),
    },
  );
  return parseJson<void>(res);
}

export async function submitInvitationRsvp(
  slug: string,
  input: {
    guest_name: string;
    attending: boolean;
    party_size: number;
    contact?: string;
    message?: string;
  },
) {
  const res = await fetch(
    apiUrl(`/api/events/${encodeURIComponent(slug)}/rsvps`),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return parseJson<InvitationRsvp>(res);
}

export async function fetchInvitationRsvps(
  slug: string,
  editKey: string,
): Promise<InvitationRsvp[]> {
  const res = await fetch(
    apiUrl(`/api/events/${encodeURIComponent(slug)}/rsvps`),
    {
      headers: invitationEditHeaders(editKey),
    },
  );
  return parseJson<InvitationRsvp[]>(res);
}

export async function adminUpdateEventInfo(event_date: string) {
  const res = await fetch(apiUrl(`/api/admin/event`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify({ event_date }),
  });
  return parseJson<EventInfo>(res);
}

export async function adminCreateProgramItem(title: string, time: string) {
  const res = await fetch(apiUrl(`/api/admin/program`), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify({ title, time }),
  });
  return parseJson<ProgramItem>(res);
}

export async function adminUpdateProgramItem(
  id: number,
  patch: { title?: string; time?: string; sort_order?: number },
) {
  const res = await fetch(apiUrl(`/api/admin/program/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify(patch),
  });
  return parseJson<ProgramItem>(res);
}

export async function adminDeleteProgramItem(id: number) {
  const res = await fetch(apiUrl(`/api/admin/program/${id}`), {
    method: "DELETE",
    headers: adminHeaders(),
  });
  return parseJson<void>(res);
}

export async function fetchRecentFelicitacoes(limit = 3) {
  const res = await fetch(
    apiUrl(`/api/screen/recent-felicitacoes?limit=${limit}`),
  );
  return parseJson<{ id: number; guest_name: string; message: string }[]>(res);
}

export async function adminListGuestPhotos() {
  const res = await fetch(apiUrl(`/api/admin/guest-photos`), {
    headers: adminHeaders(),
  });
  return parseJson<
    { id: number; guest_name: string; url: string; created_at: string }[]
  >(res);
}

export async function fetchScreenState() {
  const res = await fetch(apiUrl(`/api/screen/state`));
  return parseJson<ScreenState>(res);
}

export async function fetchScreenToast(): Promise<ScreenToast | null> {
  const res = await fetch(apiUrl(`/api/screen/next-toast`));
  if (res.status === 204) return null;
  const data = await res.json();
  if (data === null) return null;
  return data as ScreenToast;
}

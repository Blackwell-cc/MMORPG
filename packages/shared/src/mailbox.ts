/** Server-issued system mail. The client can only list, read or claim its own messages. */
export const MAIL_PAGE_SIZE = 25;
export const MAIL_TITLE_MAX = 80;
export const MAIL_BODY_MAX = 800;
export const MAIL_MAX_ATTACHMENTS = 12;
export type MailKind = "admin" | "market";
export type MailFilter = "all" | MailKind;
export interface MailItem { itemTypeId: string; qty: number }
export interface MailMessage {
  id: number;
  kind: MailKind;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  claimed: boolean;
  items: readonly MailItem[];
  coins: number;
}
export interface MailPageRequest { filter?: MailFilter; before?: number }
export type MailboxAction = { action: "summary" } | ({ action: "list" } & MailPageRequest)
  | ({ action: "read" | "claim"; id: number } & MailPageRequest);
export type MailResult = "claimed" | "already-claimed" | "no-reward" | "not-found" | "bag-full" | "unavailable";
export interface MailboxState {
  unread: number;
  pending: number;
  latest: number;
  page?: { messages: MailMessage[]; filter: MailFilter; before?: number; nextBefore?: number };
  result?: { id: number; status: MailResult };
}

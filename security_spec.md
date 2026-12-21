# Security Spec — TwibbonCeria Online Template Sharing

## Data Invariants
1. **Zero-Login Public Share Model**: Anyone can read a shared template (`get`), browse the bounded recent gallery (`list`, max 30 per query), and publish a new template (`create`) using a unique ID without logging in.
2. **Immutable Shared Links**: Once created, neither `shared_templates` nor `shared_template_assets` can be `update`d or `delete`d by clients, preventing link hijacking, vandalism, or defacement.
3. **Strict Schema & No Shadow Fields**: Every `create` payload must contain exact required/allowed keys (`hasAll` + `hasOnly`), validated primitive types, enum allowlists, and strict `.size()` limits to prevent "Denial of Wallet" exhaustion.
4. **No PII Stored**: No email addresses, phone numbers, names, or auth credentials are stored in Firestore.
5. **Separated Image Assets**: Custom frame PNGs and optional shared photos live in `shared_template_assets` with strict base64 image prefix validation and a 550 KB size cap, keeping `shared_templates` list documents compact.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`.
7. **Orphan Prevention**: Every `TemplateAsset` `create` must reference an existing `SharedTemplate` via `exists()` (or be committed together via `writeBatch` using `existsAfter()`).

## Dirty Dozen Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Shadow/Ghost Field on Create**: Valid `shared_templates` payload + extra `{ "isAdmin": true }`.
2. **Overlong Document ID**: `templateShareId` with 200 characters or invalid symbols (`../evil`).
3. **Oversized Title String**: `title` exceeding 60 chars.
4. **Invalid Aspect Ratio Enum**: `aspectRatio: "16:9"` or `"hack"`.
5. **Unbounded Stickers Array**: `stickers` list with 31 items (exceeds max 30).
6. **Wrong TextSlot Count**: `textSlots` with 1 or 3 items instead of exactly 2.
7. **Client-Spoofed Timestamp**: `createdAt` set to a client `Date` instead of `request.time`.
8. **Mutating Existing Share Link**: `update` on an existing `/shared_templates/{id}` doc.
9. **Deleting Someone's Share Link**: `delete` on an existing `/shared_templates/{id}` doc.
10. **Asset Non-Image Data URL**: `dataUrl: "data:text/html;base64,PHNjcmlwdD4="` on `shared_template_assets`.
11. **Oversized Asset Payload**: `dataUrl` exceeding 550,000 bytes.
12. **Orphaned Asset**: `TemplateAsset` created with a `templateId` that does not exist (and is not created in the same batch).

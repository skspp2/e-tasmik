# Security Specification: SISTEM e-TASMIK (SK Sri Pulai Perdana)

## 1. Data Invariants
1. **Identity & Role Integrity**: Every user document in `/users/{userId}` must have `uid == userId`. Self-registration is strictly locked to `role == 'STUDENT'`; only verified administrators (`isAdmin()`) may promote users to `TEACHER` or `ADMIN`.
2. **Verified Email Bootstrap**: Administrator bootstrap via email (`nikzairilammarnikyusoff@gmail.com`) requires `request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}`, `/teachers/{teacherId}`, and `/students/{studentId}` contain personal identifiers (`emel`, `noTelefon`, `telefonPenjaga`) and are never readable via blanket `isSignedIn()`. Students may only read/list records matching `resource.data.uid == request.auth.uid` or `resource.data.studentUid == request.auth.uid`.
4. **Relational Integrity**: Every `tasmikRecords` and `evaluations` document must reference existing documents in `/students`, `/classes`, and `/academicSessions` via `exists()` checks on creation.
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on both creation and update. Audit logs in `/auditLogs` are append-only (`update` and `delete` forbidden).
6. **Terminal State Locking**: Once a `TasmikRecord` reaches `statusSemakan == 'Disahkan'`, non-admin teachers cannot modify it (`isAdmin()` override allowed for corrections).
7. **Strict Key & Size Bounds**: Every string field enforces `.size()` limits, every ID path variable enforces `isValidId()`, and every `create`/`update` enforces `hasAll`/`hasOnly` or `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Signup**: Student attempts `POST /users/{uid}` with `{ role: 'ADMIN' }`. Expected: `PERMISSION_DENIED`.
2. **Email Spoofing**: Unverified token with `email == 'nikzairilammarnikyusoff@gmail.com'` and `email_verified == false` attempts admin write to `/schoolSettings/main`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Teacher attempts `POST /tasmikRecords/{id}` adding unknown key `isOfficialOverride: true`. Expected: `PERMISSION_DENIED`.
4. **ID Poisoning**: User attempts write to `/tasmikRecords/{1500-char-id}` or `/students/bad$id`. Expected: `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: Teacher creates `/tasmikRecords/{id}` with backdated `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **PII Scraping (Users)**: Student calls `list` on `/users` or `get` on `/users/{otherUid}`. Expected: `PERMISSION_DENIED`.
7. **PII Scraping (Students)**: Student calls `list` on `/students` without `where('uid', '==', auth.uid)` filter. Expected: `PERMISSION_DENIED`.
8. **Orphaned Tasmik Record**: Teacher creates `/tasmikRecords/{id}` pointing to non-existent `studentId: 'missing-student'`. Expected: `PERMISSION_DENIED`.
9. **Teacher Impersonation**: Teacher A creates `/tasmikRecords/{id}` with `teacherUid: 'teacher-b-uid'`. Expected: `PERMISSION_DENIED`.
10. **Terminal Lock Bypass**: Non-admin teacher updates a record whose `existing().statusSemakan == 'Disahkan'`. Expected: `PERMISSION_DENIED`.
11. **Value Poisoning**: Teacher updates `catatanGuru` with a 5,000-character string or non-string boolean. Expected: `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Any user attempts `update` or `delete` on `/auditLogs/{logId}`. Expected: `PERMISSION_DENIED`.

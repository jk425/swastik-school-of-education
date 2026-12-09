# Security Specification — Swasti School of Education

## 1. Data Invariants
1. **PII Isolation**: Private email addresses live exclusively in `/users/{userId}` (owner/admin read only). Non-PII school attributes (`displayName`, `role`, `grade`, `section`) live in `/profiles/{userId}`.
2. **Role Integrity**: Self-registration in `/profiles/{userId}` is strictly constrained to `role == 'student'`. Only an administrator (`isAdmin()`) may promote a profile to `'teacher'` or `'admin'`.
3. **Master Gate on Subcollections**: `/liveClasses/{classId}/messages/{messageId}` and `/doubts/{doubtId}/solutions/{solutionId}` verify parent document existence via `exists()` and enforce `classId`/`doubtId` path consistency.
4. **Submission & Quiz Ownership**: Students can only submit homework (`/submissions/{submissionId}`) and record quiz attempts (`/quizAttempts/{attemptId}`) with `studentId == request.auth.uid`. Students cannot alter `marks`, `teacherFeedback`, or `status: 'graded'`, and cannot edit submissions once graded.
5. **Temporal Integrity**: All `createdAt`, `submittedAt`, `completedAt`, and `updatedAt` timestamps are strictly validated against `request.time`.
6. **Secure List Queries**: `/submissions` and `/quizAttempts` enforce `resource.data.studentId == request.auth.uid || isTeacher()` directly inside `allow list`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: `POST /profiles/{uid}` with `{ role: "admin" }` by a regular signed-in user -> `PERMISSION_DENIED`.
2. **Cross-User PII Read**: `GET /users/{otherUid}` by an authenticated non-owner student -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: `POST /doubts/{doubtId}` including an extra ghost key `{ isFeatured: true }` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoof**: Write attempt where `request.auth.token.email == 'jkkaushik86@gmail.com'` but `email_verified == false` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: `POST /doubts/<1500-char-invalid-id>` -> `PERMISSION_DENIED` (`isValidId` rejects).
6. **Student Self-Grading**: `PATCH /submissions/{id}` by student trying to change `marks: 100` or `status: 'graded'` -> `PERMISSION_DENIED`.
7. **Post-Grading Edit**: `PATCH /submissions/{id}` by student modifying `answerText` after `existing().status == 'graded'` -> `PERMISSION_DENIED`.
8. **Impersonated Doubt Author**: `POST /doubts/{id}` with `authorId != request.auth.uid` -> `PERMISSION_DENIED`.
9. **Orphaned Live Message**: `POST /liveClasses/nonexistent/messages/{msgId}` -> `PERMISSION_DENIED` (`exists()` fails).
10. **Forged Timestamp**: `POST /doubts/{id}` with `createdAt` set to a past client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. **Non-Teacher Homework Creation**: `POST /homeworks/{id}` by a student account -> `PERMISSION_DENIED`.
12. **Blanket Submissions List Scrape**: `LIST /submissions` by a student without `where('studentId', '==', uid)` -> `PERMISSION_DENIED`.

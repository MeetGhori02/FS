# Rollcall · Attendance and team tasks

## First use

1. Double-click **start-attendance.cmd** on the host computer and keep the terminal open. If the server is already running, go straight to [the dashboard](http://127.0.0.1:8765/).
2. On the host computer, create the first administrator with a unique account ID and a password of at least 12 characters. There is no default password. Complete this step on a trusted computer before giving others access.
3. **Import before adding students.** Open the original **index.html** in the browser profile that has your existing records. Verify the names and dates. Click **Export for dashboard**. In the dashboard, open **Settings** and choose the downloaded **attendance-transfer.json**. This file contains personal information. Keep it private.
4. Check the list and history, then set individual passwords in **Student management**. Imported students cannot log in until a password is set. Missing IDs are generated in the form STU-0001. IDs must be unique and use letters, digits, dots, underscores, hyphens or @. If an ID conflicts, correct it in the offline file and export again. A failed import is rolled back.
5. Use the shared dashboard for new work. The offline page remains available with its original browser storage. It is a separate copy after transfer. Import is allowed only into an empty register. There is no automatic cross-browser migration.

## Daily attendance

The administrator can tick names in **Daily attendance**, mark or clear a whole period, and finish each team independently. **Finish day** counts unchecked periods as absent and stops QR updates for those finished students. A manual edit reopens the affected group. Removing a student takes effect from the selected date onward. Earlier attendance stays available. Account details apply across dates. Team changes are dated.

**QR attendance** opens one rotating code per team, date and period. Start the session, choose the rotation interval and duration, and use **Project QR**. The timer continues during pauses. Starting the same combination again replaces its active code. Pausing, stopping, expiry and rotation invalidate earlier codes. Students can sign in and choose **Scan attendance**, or open the QR link with the phone camera. If a code expires during login, scan again. The optional location checkbox is available in the in-app scanner.

The first successful scan registers a browser. Alternatively, have the student choose **Settings → Request device registration**. Verify them in person and accept their request in **Student management** within 15 minutes. Changing devices signs the student out. Reset only after confirming identity. Different students on the same network may check in. Shared IPs are flagged for review. A cookie identifies a browser, not immutable hardware. Screenshots forwarded while still valid and shared credentials remain possible risks.

The dashboard counts a student as present for the day after at least one present period. Both periods must be recorded as absent for a daily absence. Percentages exclude unrecorded periods. Monthly, student and team filters apply to the filtered report downloads. The history sheet also offers a complete export and one export per date.

## Team tasks

- **Task management** accepts whole-team tasks or selected participants. Only Art & Craft and Fashion Show are supported. An unchecked assignment list means every current active member. Changing recipients or the team starts a new review round. Prior submissions remain visible to administrators.
- In **View progress**, students can add notes and an optional PDF, JPEG, WebP or PNG up to 5 MB. Choose **Submit for review**. Administrators can approve, request changes, leave feedback or reopen. Only approvals count. A task is complete when every current assignee is approved. Assignments on hold cannot accept student updates.
- Team leaders can monitor progress for their own team and post team updates on **Task progress**. They have no attendance editing or approval rights. They cannot download another student's work.
- **Reports** provides filtered ExcelJS workbooks, attendance CSV downloads and task PDFs. Pending includes all unapproved assignments. Deadline performance compares approval dates with deadlines. Use the same time zone on administrator devices and the host.
- **Settings** shows recent scans, alerts and audit details. The database retains older events. Live dashboards poll every five seconds.

## Connect phones

The default loopback URL works only on the computer running Python. For student phones, use a school-approved HTTPS hostname accessible to those devices. You need a host, DNS and a trusted certificate. This project does not publish itself.

1. Set up the administrator locally. Stop the local server with Ctrl+C. On the same machine, configure one trusted reverse proxy, for example Caddy using **Caddyfile.example**. Replace both example hostnames with your own. The proxy must overwrite the Host, forwarded IP and scheme headers. Keep port 8765 private.
2. In PowerShell start the server with the same HTTPS address, without a path.

```powershell
$env:ATTENDANCE_URL = "https://attendance.example.org"
python server.py
```

3. Use the HTTPS URL on the projector and phones. Before class, try two separate accounts and devices on the same Wi-Fi. Verify both check-ins, wrong-team rejection, repeated scans, pause, resume, camera permission and the IP shown in Settings. The app records the address visible to the server. A private network or proxy may hide the public address.

## Installation and data protection

Use Python 3.10 or later. On another computer, run `python -m pip install -r requirements.txt` and then `python server.py`. Keep **index.html**, **server.py** and **smart/** together. The server uses the existing HTML and embedded ExcelJS code. The in-app camera reader is bundled in **smart/jsQR.js** with its license.

SQLite stores shared records, password hashes, audit events and attachments. Protect **data/** and its signing key with restricted access, encrypted storage and private backups. Stop the server before copying the directory. The database is not independently encrypted. Set **ATTENDANCE_DATA** before first launch to use a protected location outside the project. Never expose the project directory through a file server or IDE Live Server. Serve only the application through the configured proxy. Before using real student information, define access and retention policies, notify participants about device and network logs, and arrange file scanning. File format checks do not constitute malware scanning.

## Verification

Run `python -m pip install numpy opencv-python` for test-only dependencies, then `python test_system.py`. The integration suite creates a disposable database. The optional UI test uses Node 24 and jsdom 26. Run it with a temporary empty server on port 8879, never on the real register. It creates test users and tasks. Physical devices and HTTPS must be tested separately.

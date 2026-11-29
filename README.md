# TaskFlow — AI-Powered Cloud To-Do List Application

Aplikasi manajemen tugas harian berbasis cloud yang dilengkapi dengan asisten produktivitas AI untuk rekomendasi prioritas tugas secara otomatis.

## Arsitektur Cloud
* **Frontend Hosting & CI/CD:** AWS Amplify (`https://main.d13ka39n5rlf6r.amplifyapp.com`)
* **Monitoring & Observability:** Amazon CloudWatch (`AWS/AmplifyHosting` — Dashboard `TaskFlow-Monitoring`)
* **NoSQL Database:** Amazon DynamoDB (Tabel `TaskFlowTasks2`, Region `us-east-1`)
* **Backend REST API:** Vercel Serverless Functions (`https://taskflow-app-gx1r.vercel.app/api/tasks`)
* **Source Control:** GitHub (`https://github.com/muhammadrafiabhinaya43-pixel/taskflow-app`)

## Fitur Utama
* **Manajemen Tugas (CRUD):** Tambah, edit, hapus, cari, dan filter tugas berdasarkan status penyelesaian.
* **Statistik Produktivitas Real-Time:** Kalkulasi otomatis persentase progres penyelesaian tugas.
* **AI Task Assistant:** Analisis prioritas tugas tertunda dan rekomendasi pengerjaan berdasarkan tingkat urgensi dan tenggat waktu.
* **Cloud Monitoring & Persistence:** Pemantauan trafik HTTP/latensi melalui Amazon CloudWatch dan penyimpanan data terstruktur menggunakan skema NoSQL DynamoDB serta local storage fallback.

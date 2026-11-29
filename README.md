# TaskFlow — AI-Powered Cloud To-Do List Application

Aplikasi manajemen tugas harian berbasis hybrid cloud yang dilengkapi asisten produktivitas AI untuk analisis prioritas tugas secara otomatis.

## Arsitektur & Layanan Cloud
* **Frontend Hosting & CI/CD:** AWS Amplify (`https://main.d13ka39n5rlf6r.amplifyapp.com`)
* **Monitoring & Observability:** Amazon CloudWatch (`AWS/AmplifyHosting` — Dasbor `TaskFlow-Monitoring`)
* **Database NoSQL:** Amazon DynamoDB (Tabel `TaskFlowTasks2`, Region `us-east-1`)
* **Backend REST API:** Vercel Serverless Functions (`https://taskflow-app-gx1r.vercel.app/api/tasks`)
* **Source Control:** GitHub (`https://github.com/muhammadrafiabhinaya43-pixel/taskflow-app`)

## Fitur Utama
* **Manajemen Tugas (CRUD):** Tambah, edit, hapus, cari, dan filter tugas berdasarkan status penyelesaian.
* **Statistik Produktivitas Real-Time:** Perhitungan persentase progres penyelesaian tugas secara otomatis.
* **AI Task Assistant:** Rekomendasi pengerjaan tugas berdasarkan tingkat prioritas dan tenggat waktu.
* **Hybrid Cloud Persistence & Monitoring:** Pemantauan trafik HTTP/latensi melalui Amazon CloudWatch, skema penyimpanan NoSQL di Amazon DynamoDB, serta integrasi REST API Serverless dengan local storage fallback.

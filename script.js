// Fitur AI: Memecah tugas terdekat menjadi 3 langkah sub-tugas otomatis
async function aiBreakdownTask() {
  const pending = tasks
    .filter(t => !t.completed)
    .map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  if (pending.length === 0) {
    alert("Belum ada tugas aktif untuk dipecah oleh AI. Tambahkan 1 tugas terlebih dahulu!");
    return;
  }

  const target = pending[0].task;
  const steps = [
    {
      name: `[Tahap 1] Riset & Persiapan: ${target.name}`,
      desc: `Kumpulkan bahan, referensi, dan kebutuhan awal untuk menyelesaikan "${target.name}".`
    },
    {
      name: `[Tahap 2] Eksekusi Inti: ${target.name}`,
      desc: `Kerjakan bagian utama dari "${target.name}" secara fokus tanpa distraksi.`
    },
    {
      name: `[Tahap 3] Finalisasi & Cek Ulang: ${target.name}`,
      desc: `Periksa kelengkapan hasil akhir sebelum batas waktu (${target.deadline || "deadline"}).`
    }
  ];

  for (let i = steps.length - 1; i >= 0; i--) {
    const newTask = {
      id: (Date.now() + i).toString(),
      name: steps[i].name,
      desc: steps[i].desc,
      category: target.category || "Kuliah",
      deadline: target.deadline || "",
      completed: false
    };
    tasks.unshift(newTask);
    try {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask)
      });
    } catch (e) {}
  }

  syncLocal();
  renderTasks();
  if ($("aiMessage")) {
    $("aiMessage").innerHTML = `⚡ <strong>AI Auto-Breakdown Berhasil!</strong><br><br>Tugas <em>"${escapeHTML(target.name)}"</em> telah dipecah menjadi <strong>3 tahapan kerja</strong> dengan deadline yang tersinkronisasi agar lebih mudah dicicil.`;
  }
}

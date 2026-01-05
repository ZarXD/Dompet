export const prerender = false;
import type { APIRoute } from 'astro';

const GITHUB_TOKEN = import.meta.env.GITHUB_TOKEN;
const USER = import.meta.env.GITHUB_USER;
const REPO = import.meta.env.GITHUB_REPO;
const FILE_PATH = import.meta.env.GITHUB_FILE_PATH;

const API_URL = `https://api.github.com/repos/${USER}/${REPO}/contents/${FILE_PATH}`;

// Helper: Header Auth biar GitHub ngebolehin masuk
const headers = {
  'Authorization': `Bearer ${GITHUB_TOKEN}`,
  'Accept': 'application/vnd.github.v3+json',
  'Content-Type': 'application/json',
};

// GET: Ambil data dari GitHub
export const GET: APIRoute = async () => {
  try {
    const res = await fetch(API_URL, { headers });
    
    // Kalau file belum ada (404), kita balikin array kosong biar gak error
    if (res.status === 404) {
      return new Response(JSON.stringify([]), { status: 200 });
    }

    const data = await res.json();
    
    // GitHub ngasih konten dalam format Base64, kita decode dulu ke text biasa
    const content = Buffer.from(data.content, 'base64').toString('utf-8');
    
    return new Response(content, { status: 200 });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Gagal ambil data GitHub' }), { status: 500 });
  }
};

// POST: Update data ke GitHub (Commit)
export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();

  if (!body.desc || !body.amount || !body.type) {
    return new Response(JSON.stringify({ error: 'Data gak lengkap' }), { status: 400 });
  }

  try {
    // 1. Ambil file lama dulu (kita butuh "sha"-nya buat update)
    const getRes = await fetch(API_URL, { headers });
    let currentData = [];
    let sha = null;

    if (getRes.status === 200) {
      const fileData = await getRes.json();
      sha = fileData.sha; // Ini penting! ID versi file terakhir
      const content = Buffer.from(fileData.content, 'base64').toString('utf-8');
      currentData = JSON.parse(content);
    }

    // 2. Tambah transaksi baru ke array
    const newItem = {
      id: Date.now(),
      date: new Date().toISOString().split('T')[0],
      ...body
    };
    currentData.push(newItem);

    // 3. Encode balik ke Base64
    const updatedContent = Buffer.from(JSON.stringify(currentData, null, 2)).toString('base64');

    // 4. PUT Request ke GitHub (Ini proses "Commit & Push")
    const putBody = {
      message: `Update keuangan: ${body.desc}`, // Pesan commit otomatis
      content: updatedContent,
      sha: sha // Kalau file baru, sha null/undefined gak masalah di logic tertentu, tapi buat update wajib ada
    };

    const putRes = await fetch(API_URL, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putBody)
    });

    if (!putRes.ok) {
        const err = await putRes.json();
        console.error(err);
        throw new Error('Gagal push ke GitHub');
    }

    return new Response(JSON.stringify(newItem), { status: 200 });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};

export const prerender = false;
import type { APIRoute } from 'astro';
import { encryptData, decryptData, isEncrypted, validateEncryptionKey } from '../../utils/crypto';

const GITHUB_TOKEN = import.meta.env.GITHUB_TOKEN;
const USER = import.meta.env.GITHUB_USER;
const REPO = import.meta.env.GITHUB_REPO;
const FILE_PATH = import.meta.env.GITHUB_FILE_PATH;
const ENCRYPTION_KEY = import.meta.env.ENCRYPTION_KEY;

const API_URL = `https://api.github.com/repos/${USER}/${REPO}/contents/${FILE_PATH}`;

const headers = {
  'Authorization': `Bearer ${GITHUB_TOKEN}`,
  'Accept': 'application/vnd.github.v3+json',
  'Content-Type': 'application/json',
};

const USE_ENCRYPTION = validateEncryptionKey(ENCRYPTION_KEY);

// GET: Fetch transactions from GitHub
export const GET: APIRoute = async () => {
  try {
    const res = await fetch(API_URL, { headers });

    if (res.status === 404) {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!res.ok) {
      throw new Error(`GitHub API error: ${res.status}`);
    }

    const data = await res.json();
    const content = Buffer.from(data.content, 'base64').toString('utf-8');

    let parsedData = [];

    // CRITICAL: Decrypt before parsing if encrypted
    if (USE_ENCRYPTION && isEncrypted(content)) {
      try {
        const decrypted = await decryptData(content, ENCRYPTION_KEY!);
        parsedData = JSON.parse(decrypted);
      } catch (decryptError) {
        console.error('❌ Decryption failed on GET:', decryptError);
        return new Response(JSON.stringify({ error: 'Failed to decrypt data' }), { status: 500 });
      }
    } else {
      parsedData = JSON.parse(content);
    }

    return new Response(JSON.stringify(parsedData), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('❌ GET /api/transaksi error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
};

// POST: Add new transaction
export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();

  if (!body.desc || !body.amount || !body.type) {
    return new Response(JSON.stringify({ error: 'Incomplete data' }), { status: 400 });
  }

  try {
    const getRes = await fetch(API_URL, { headers });
    let currentData = [];
    let sha = null;

    if (getRes.status === 200) {
      const fileData = await getRes.json();
      sha = fileData.sha;
      const content = Buffer.from(fileData.content, 'base64').toString('utf-8');

      // CRITICAL FIX: Decrypt before parsing if encrypted
      try {
        if (USE_ENCRYPTION && isEncrypted(content)) {
          console.log('🔓 Decrypting existing data...');
          const decrypted = await decryptData(content, ENCRYPTION_KEY!);
          currentData = JSON.parse(decrypted);
        } else {
          currentData = JSON.parse(content);
        }
      } catch (parseError) {
        console.error('❌ Parse/Decrypt error on POST:', parseError);
        currentData = []; // Start fresh if parse fails
      }
    }

    // Create date in WIB timezone
    const now = new Date();
    const wibDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));

    const newItem = {
      id: Date.now(),
      date: wibDate.toISOString().split('T')[0],
      timestamp: now.toISOString(),
      desc: body.desc,
      amount: body.amount,
      type: body.type,
      category: body.category || 'Lainnya',
      notes: body.notes || ''
    };
    currentData.push(newItem);

    let dataString = JSON.stringify(currentData, null, 2);

    // Encrypt if key is available
    if (USE_ENCRYPTION) {
      try {
        console.log('🔒 Encrypting data...');
        dataString = await encryptData(dataString, ENCRYPTION_KEY!);
      } catch (encryptError) {
        console.error('❌ Encryption failed on POST:', encryptError);
        return new Response(JSON.stringify({ error: 'Encryption failed' }), { status: 500 });
      }
    }

    const updatedContent = Buffer.from(dataString).toString('base64');

    const putBody = {
      message: `MyDompet: Add ${body.type} - ${body.desc}`,
      content: updatedContent,
      sha: sha
    };

    const putRes = await fetch(API_URL, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putBody)
    });

    if (!putRes.ok) {
      const errorText = await putRes.text();
      console.error('❌ GitHub PUT failed:', putRes.status, errorText);
      throw new Error(`Failed to save to GitHub: ${putRes.status}`);
    }

    console.log('✅ Transaction added successfully:', newItem.id);
    return new Response(JSON.stringify(newItem), { status: 200 });

  } catch (error) {
    console.error('❌ POST /api/transaksi error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
};

// PUT: Update existing transaction
export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const res = await fetch(API_URL, { headers });

    if (!res.ok) throw new Error('Failed to fetch from GitHub');

    const data = await res.json();
    const content = Buffer.from(data.content, 'base64').toString('utf-8');
    const sha = data.sha;

    // CRITICAL FIX: Decrypt before parsing if encrypted
    let currentData = [];
    if (USE_ENCRYPTION && isEncrypted(content)) {
      console.log('🔓 Decrypting for PUT...');
      const decrypted = await decryptData(content, ENCRYPTION_KEY!);
      currentData = JSON.parse(decrypted);
    } else {
      currentData = JSON.parse(content);
    }

    const index = currentData.findIndex((t: any) => t.id === body.id);
    if (index === -1) {
      return new Response(JSON.stringify({ error: 'Transaction not found' }), { status: 404 });
    }

    currentData[index] = {
      ...currentData[index],
      desc: body.desc,
      amount: body.amount,
      type: body.type,
      category: body.category || 'Lainnya',
      notes: body.notes || '',
      date: body.date || currentData[index].date
    };

    let dataString = JSON.stringify(currentData, null, 2);

    // Encrypt if key is available
    if (USE_ENCRYPTION) {
      console.log('🔒 Encrypting for PUT...');
      dataString = await encryptData(dataString, ENCRYPTION_KEY!);
    }

    const updatedContent = Buffer.from(dataString).toString('base64');

    const putBody = {
      message: `MyDompet: Update ${body.type} - ${body.desc}`,
      content: updatedContent,
      sha: sha
    };

    const putRes = await fetch(API_URL, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putBody)
    });

    if (!putRes.ok) {
      throw new Error('Failed to update on GitHub');
    }

    console.log('✅ Transaction updated:', body.id);
    return new Response(JSON.stringify(currentData[index]), { status: 200 });

  } catch (error) {
    console.error('❌ PUT /api/transaksi error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
};

// DELETE: Remove a transaction
export const DELETE: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const res = await fetch(API_URL, { headers });

    if (!res.ok) throw new Error('Failed to fetch from GitHub');

    const data = await res.json();
    const content = Buffer.from(data.content, 'base64').toString('utf-8');
    const sha = data.sha;

    // CRITICAL FIX: Decrypt before parsing if encrypted
    let currentData = [];
    if (USE_ENCRYPTION && isEncrypted(content)) {
      console.log('🔓 Decrypting for DELETE...');
      const decrypted = await decryptData(content, ENCRYPTION_KEY!);
      currentData = JSON.parse(decrypted);
    } else {
      currentData = JSON.parse(content);
    }

    const filteredData = currentData.filter((t: any) => t.id !== body.id);

    if (filteredData.length === currentData.length) {
      return new Response(JSON.stringify({ error: 'Transaction not found' }), { status: 404 });
    }

    let dataString = JSON.stringify(filteredData, null, 2);

    // Encrypt if key is available
    if (USE_ENCRYPTION) {
      console.log('🔒 Encrypting for DELETE...');
      dataString = await encryptData(dataString, ENCRYPTION_KEY!);
    }

    const updatedContent = Buffer.from(dataString).toString('base64');

    const putBody = {
      message: 'MyDompet: Delete transaction',
      content: updatedContent,
      sha: sha
    };

    const putRes = await fetch(API_URL, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putBody)
    });

    if (!putRes.ok) {
      throw new Error('Failed to delete on GitHub');
    }

    console.log('✅ Transaction deleted:', body.id);
    return new Response(JSON.stringify({ success: true }), { status: 200 });

  } catch (error) {
    console.error('❌ DELETE /api/transaksi error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
};

export const prerender = false;
import type { APIRoute } from 'astro';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const POST: APIRoute = async ({ request }) => {
    try {
        let body;
        try {
            body = await request.json();
        } catch (parseError) {
            return new Response(JSON.stringify({ error: 'Invalid JSON in request body' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const { image } = body;

        if (!image) {
            return new Response(JSON.stringify({ error: 'Image data is required' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Get API key from environment
        const apiKey = import.meta.env.GEMINI_API_KEY;
        if (!apiKey) {
            return new Response(JSON.stringify({ error: 'API key not configured' }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        // Remove base64 prefix if exists
        const base64Image = image.replace(/^data:image\/\w+;base64,/, '');

        const prompt = `Analyze this receipt image and extract the following information in JSON format:
{
  "merchant": "name of the store/merchant",
  "amount": "total amount (numbers only, no currency symbol)",
  "category": "one of: Makanan, Transport, Belanja, Hiburan, Tagihan, Kesehatan, Pendidikan, or Lainnya",
  "date": "transaction date in YYYY-MM-DD format if visible, otherwise use today's date",
  "items": ["list of items purchased if visible"]
}

Guidelines:
- Extract the total amount (grand total/total bayar)
- Determine the most appropriate category based on the merchant and items
- Use Indonesian language for merchant name if it's Indonesian
- If you can't find specific information, use reasonable defaults

Return ONLY the JSON object, no additional text.`;

        const result = await model.generateContent([
            {
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: base64Image
                }
            },
            prompt
        ]);

        const response = await result.response;
        const text = response.text();

        // Parse the JSON response
        let extractedData;
        try {
            // Remove markdown code blocks if present
            const jsonText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            extractedData = JSON.parse(jsonText);
        } catch (e) {
            console.error('Failed to parse JSON:', text);
            return new Response(JSON.stringify({ error: 'Failed to parse AI response' }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        return new Response(JSON.stringify({
            success: true,
            data: extractedData
        }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error scanning receipt:', error);
        return new Response(JSON.stringify({
            error: 'Failed to scan receipt',
            details: errorMessage
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
};

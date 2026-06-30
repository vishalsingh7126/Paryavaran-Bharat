import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  return handleProxy(request);
}

export async function POST(request: NextRequest) {
  return handleProxy(request);
}

export async function PUT(request: NextRequest) {
  return handleProxy(request);
}

export async function DELETE(request: NextRequest) {
  return handleProxy(request);
}

export async function PATCH(request: NextRequest) {
  return handleProxy(request);
}

export async function OPTIONS(request: NextRequest) {
  return handleProxy(request);
}

export async function HEAD(request: NextRequest) {
  return handleProxy(request);
}

async function handleProxy(request: NextRequest) {
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
  const { pathname, search } = request.nextUrl;

  const cleanBackendUrl = backendUrl.replace(/\/$/, "");
  let cleanPath = pathname;

  // Handle double-baked /api/v1 prefix gracefully if backendUrl already contains it
  if (cleanBackendUrl.endsWith("/api/v1") && pathname.startsWith("/api/v1")) {
    cleanPath = pathname.substring(7); // Removes '/api/v1'
  }

  const targetUrl = `${cleanBackendUrl}${cleanPath}${search}`;
  console.log(`[API Proxy] Forwarding ${request.method} ${pathname}${search} -> ${targetUrl}`);

  const headers = new Headers(request.headers);
  // Remove host and connection headers to avoid issues with target server
  headers.delete("host");
  headers.delete("connection");

  // Remove content headers for GET/HEAD/OPTIONS requests to prevent Node.js fetch hangs
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    headers.delete("content-length");
    headers.delete("content-type");
  }

  try {
    let body: any = undefined;
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      body = await request.blob();
    }

    const res = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
    });

    const resHeaders = new Headers(res.headers);
    // Remove headers that can cause mismatch when Next.js re-packages the response
    resHeaders.delete("content-encoding");
    resHeaders.delete("content-length");
    resHeaders.delete("transfer-encoding");

    // Handle empty body responses (e.g., 204 No Content)
    if (res.status === 204 || !res.body) {
      return new NextResponse(null, {
        status: res.status,
        statusText: res.statusText,
        headers: resHeaders,
      });
    }

    const contentType = resHeaders.get("content-type") || "";
    // Robust parsing: use json for application/json, stream arrayBuffer for binary/other files (like report PDFs)
    if (contentType.includes("application/json")) {
      const bodyData = await res.json();
      return NextResponse.json(bodyData, {
        status: res.status,
        headers: resHeaders,
      });
    } else {
      const arrayBuffer = await res.arrayBuffer();
      return new NextResponse(arrayBuffer, {
        status: res.status,
        statusText: res.statusText,
        headers: resHeaders,
      });
    }
  } catch (error: any) {
    console.error(`[API Proxy Error] ${request.method} ${pathname}:`, error);
    return NextResponse.json(
      { detail: `API proxy connection error: ${error.message}` },
      { status: 502 }
    );
  }
}

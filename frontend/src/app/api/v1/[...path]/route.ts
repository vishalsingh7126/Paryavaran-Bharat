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

  const targetUrl = `${backendUrl.replace(/\/$/, "")}${pathname}${search}`;
  console.log(`[API Proxy] Forwarding ${request.method} ${pathname}${search} -> ${targetUrl}`);

  const headers = new Headers(request.headers);
  // Remove host and connection headers to avoid issues with target server
  headers.delete("host");
  headers.delete("connection");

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
    // Remove content-encoding to avoid issues if Vercel re-compresses response
    resHeaders.delete("content-encoding");

    return new NextResponse(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: resHeaders,
    });
  } catch (error: any) {
    console.error(`[API Proxy Error] ${request.method} ${pathname}:`, error);
    return NextResponse.json(
      { detail: `API proxy connection error: ${error.message}` },
      { status: 502 }
    );
  }
}

import { NextResponse } from "next/server";

function twiml(xml: string) {
  return new NextResponse(xml, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const conference = url.searchParams.get("conference");
  if (!conference) return twiml(`<Response><Say>Missing conference.</Say><Hangup/></Response>`);

  return twiml(`
<Response>
  <Dial>
    <Conference startConferenceOnEnter="true" endConferenceOnExit="true">${conference}</Conference>
  </Dial>
</Response>`.trim());
}


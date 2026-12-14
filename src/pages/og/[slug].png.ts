import type { APIRoute, GetStaticPaths } from 'astro';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { allRoutines, routineDateRangeLabel } from '@/lib/routines';
import type { Routine, Department } from '@/data/types';

// Load fonts once at module scope (build time).
// Use process.cwd() so this works after Astro bundles the endpoint.
const fontRegular = readFileSync(resolve(process.cwd(), 'src/assets/fonts/SpaceGrotesk-Regular.ttf'));
const fontBold = readFileSync(resolve(process.cwd(), 'src/assets/fonts/SpaceGrotesk-Bold.ttf'));

type OgEntry =
  | { kind: 'routine'; routine: Routine }
  | { kind: 'department'; routine: Routine; dept: Department };

function slugForRoutine(routine: Routine): string {
  // matches /og/<slug>.png
  return `${routine.program}-${routine.year}-${routine.session}`;
}

function slugForDepartment(routine: Routine, dept: Department): string {
  return `${routine.program}-${routine.year}-${routine.session}-${dept.id}`;
}

export const getStaticPaths: GetStaticPaths = () => {
  const paths: { params: { slug: string }; props: OgEntry }[] = [];
  for (const routine of allRoutines) {
    paths.push({ params: { slug: slugForRoutine(routine) }, props: { kind: 'routine', routine } });
    for (const dept of routine.departments) {
      paths.push({ params: { slug: slugForDepartment(routine, dept) }, props: { kind: 'department', routine, dept } });
    }
  }
  return paths;
};

function buildMarkup(entry: OgEntry) {
  const isDept = entry.kind === 'department';
  const routine = entry.routine;
  const dept = isDept ? entry.dept : null;

  const kicker = isDept
    ? `${routine.programLabel} ${routine.yearLabel} · Session ${routine.session}`
    : `National University Bangladesh`;
  const title = isDept ? dept!.name : `${routine.programLabel} ${routine.yearLabel}`;
  const title2 = isDept ? `Exam Routine ${routine.session}` : `Exam Routine ${routine.session}`;
  const sub = isDept
    ? `${dept!.group} · ${dept!.exams.length} exams · ${routine.examTimeLabel} daily`
    : `${routine.departments.length} departments · ${routineDateRangeLabel(routine)}`;
  const footerLeft = 'nu-exam-routine';
  const footerRight = isDept
    ? `${routine.title}`
    : `জাতীয় বিশ্ববিদ্যালয় · nu.ac.bd`;

  // Satori element tree
  return {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#F6F1E7',
        color: '#1A1A18',
        fontFamily: 'Space Grotesk',
        padding: '48px',
        position: 'relative',
      },
      children: [
        // top border accent
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              top: '0',
              left: '0',
              right: '0',
              height: '10px',
              backgroundColor: '#D4FF00',
              display: 'flex',
            },
          },
        },
        // outer frame
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              top: '24px',
              left: '24px',
              right: '24px',
              bottom: '24px',
              border: '4px solid #1A1A18',
              display: 'flex',
            },
          },
        },
        // content
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
              padding: '28px 28px 20px 28px',
            },
            children: [
              // header row
              {
                type: 'div',
                props: {
                  style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', alignItems: 'center', gap: '14px' },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                width: '18px',
                                height: '18px',
                                backgroundColor: '#D4FF00',
                                border: '3px solid #1A1A18',
                                display: 'flex',
                              },
                            },
                          },
                          {
                            type: 'div',
                            props: {
                              style: { fontSize: '22px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase' as const },
                              children: 'NU EXAM ROUTINE',
                            },
                          },
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          padding: '10px 16px',
                          backgroundColor: '#D4FF00',
                          border: '3px solid #1A1A18',
                          fontSize: '18px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                        },
                        children: isDept ? dept!.group : routine.programLabel.toUpperCase(),
                      },
                    },
                  ],
                },
              },
              // main title
              {
                type: 'div',
                props: {
                  style: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '24px' },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: '24px', fontWeight: 700, color: '#4D4D46', letterSpacing: '0.5px' },
                        children: kicker,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: isDept && dept!.name.length > 18 ? '78px' : '92px',
                          fontWeight: 700,
                          lineHeight: 0.95,
                          letterSpacing: '-2px',
                          maxWidth: '980px',
                        },
                        children: title,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '54px',
                          fontWeight: 700,
                          lineHeight: 1.05,
                          color: '#1A1A18',
                          backgroundColor: '#D4FF00',
                          padding: '6px 14px',
                          alignSelf: 'flex-start',
                          border: '3px solid #1A1A18',
                          marginTop: '8px',
                        },
                        children: title2,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: '28px', fontWeight: 400, color: '#4D4D46', marginTop: '18px' },
                        children: sub,
                      },
                    },
                  ],
                },
              },
              // footer
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    borderTop: '3px solid #1A1A18',
                    paddingTop: '18px',
                    marginTop: '24px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', flexDirection: 'column', gap: '4px' },
                        children: [
                          { type: 'div', props: { style: { fontSize: '20px', fontWeight: 700 }, children: footerLeft } },
                          { type: 'div', props: { style: { fontSize: '18px', color: '#4D4D46' }, children: 'National University exam routine · countdown · department-wise' } },
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: '18px', fontWeight: 700, color: '#4D4D46', maxWidth: '520px', textAlign: 'right' as const },
                        children: footerRight,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  };
}

export const GET: APIRoute = async ({ props }) => {
  const entry = props as OgEntry;
  const markup = buildMarkup(entry);

  const svg = await satori(markup as any, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Space Grotesk', data: fontRegular, weight: 400, style: 'normal' },
      { name: 'Space Grotesk', data: fontBold, weight: 700, style: 'normal' },
    ],
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  });
  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};

import { createLocalReq, initTransaction, killTransaction, type Endpoint, type Payload, type PayloadRequest } from 'payload'
import { reasonOf } from './publishAll'

/**
 * Schedule a story to go live at a set time (Raghav 2026-12-27). Replaces Payload's own schedule drawer, which guessed
 * "Unpublish" for some drafts while its Publish/Unpublish choice was hidden, so stories never went live.
 *
 *  GET  /api/schedule-story?id=…              -> { at } the pending scheduled publish of that story, or { at: null }
 *  POST /api/schedule-story { id, at }        -> schedules a PUBLISH at `at` (ISO time, at least 1 minute ahead, max 1 year).
 *                                                First a trial publish inside a database transaction that is rolled back:
 *                                                a story that could not be published (no photo, tags, SEO…) is refused
 *                                                with the reasons, instead of silently failing at the set time.
 *                                                An earlier schedule of the same story is replaced.
 *  POST /api/schedule-story { id, cancel: true } -> removes the pending schedule.
 * Editor / Admin only. The job is Payload's own `schedulePublish` task, run every minute by the server cron.
 */
type Staff = { id: number | string; role?: string; collection?: string } | null
const staff = (req: PayloadRequest) => {
  const u = req.user as Staff
  return u && (u.role === 'admin' || u.role === 'editor') ? u : null
}

async function pendingJobs(payload: Payload, id: number | string) {
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: { taskSlug: { equals: 'schedulePublish' }, completedAt: { exists: false }, hasError: { not_equals: true } },
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  return docs.filter((j) => {
    const input = (j as { input?: { doc?: { relationTo?: string; value?: string | number } } }).input
    return input?.doc?.relationTo === 'articles' && String(input.doc.value) === String(id)
  })
}

export const scheduleStoryGetEndpoint: Endpoint = {
  path: '/schedule-story',
  method: 'get',
  handler: async (req) => {
    if (!staff(req)) return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const id = new URL(req.url ?? '', 'http://x').searchParams.get('id')
    if (!id) return Response.json({ error: 'id missing' }, { status: 400 })
    const jobs = (await pendingJobs(req.payload, id)).filter((j) => ((j.input as { type?: string })?.type ?? 'publish') === 'publish')
    const at = jobs.map((j) => j.waitUntil as string | undefined).filter(Boolean).sort()[0] ?? null
    return Response.json({ at })
  },
}

export const scheduleStoryEndpoint: Endpoint = {
  path: '/schedule-story',
  method: 'post',
  handler: async (req) => {
    const user = staff(req)
    if (!user) return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { id?: number | string; at?: string; cancel?: boolean } | null
    const id = body?.id
    if (!id) return Response.json({ error: 'id missing' }, { status: 400 })
    const { payload } = req
    const story = await payload.findByID({ collection: 'articles', id, draft: true, depth: 0, overrideAccess: true }).catch(() => null)
    if (!story || story.deletedAt) return Response.json({ error: 'Story not found.' }, { status: 404 })

    const old = await pendingJobs(payload, id)
    const removeOld = async () => {
      for (const j of old) await payload.delete({ collection: 'payload-jobs', id: j.id, overrideAccess: true })
    }
    if (body?.cancel) {
      await removeOld()
      return Response.json({ ok: true, cancelled: old.length })
    }

    const at = new Date(String(body?.at ?? ''))
    if (Number.isNaN(at.getTime())) return Response.json({ error: 'Choose a date and time.' }, { status: 400 })
    if (at.getTime() < Date.now() + 60_000) return Response.json({ error: 'Choose a time at least 1 minute from now.' }, { status: 400 })
    if (at.getTime() > Date.now() + 366 * 86_400_000) return Response.json({ error: 'Choose a time within one year.' }, { status: 400 })

    // Trial publish, rolled back: the same checks the real publish runs at the set time.
    const trial = await createLocalReq({ user: req.user ?? undefined, context: { skipRevalidate: true, skipLog: true, scheduleTrial: true } }, payload)
    // Only inside a real transaction: without one the trial would really publish the story, so it is skipped.
    if (await initTransaction(trial)) {
      try {
        await payload.update({ collection: 'articles', id, data: { _status: 'published' }, depth: 0, user: req.user, req: trial, overrideAccess: false })
      } catch (e) {
        return Response.json({ error: `This story cannot be published yet. ${reasonOf(e)}` }, { status: 400 })
      } finally {
        await killTransaction(trial)
      }
    } else payload.logger.warn('schedule-story: no database transaction, trial publish skipped')

    await removeOld()
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'articles', value: String(id) }, timezone: 'Asia/Kolkata', user: { relationTo: user.collection ?? 'users', value: user.id } } as never,
      waitUntil: at,
    })
    return Response.json({ ok: true, at: at.toISOString() })
  },
}

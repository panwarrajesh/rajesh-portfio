import React, { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Eye, RefreshCw, RotateCcw, ScanFace, ShieldAlert, Upload, UserCheck, UserX } from 'lucide-react'

/**
 * Browser Camera Presence & Optional Visual Face-Match Detector (Privacy-First):
 * - Explicit permission only (never hidden activation)
 * - Immediate Camera-Off stops all MediaStream tracks
 * - Uses native FaceDetector when available, else on-device luminance/skin-region presence
 * - Compares live snapshot in-memory ONLY against Rajesh reference photo (never saves frames)
 * - Re-checks periodically so switching to another person updates status smoothly
 * - Authenticated Owner can update/change the reference face photo via live camera or upload
 */
export default function CameraPresenceGuard({
  onPresenceEvent,
  isOwnerAuthenticated = false,
  ownerToken = '',
}) {
  const [status, setStatus] = useState('inactive') // 'inactive' | 'requesting' | 'active' | 'denied' | 'unsupported'
  const [personPresent, setPersonPresent] = useState(false)
  const [detectorKind, setDetectorKind] = useState('presence')
  const [faceChecking, setFaceChecking] = useState(false)
  const [faceUpdating, setFaceUpdating] = useState(false)
  const [faceMsg, setFaceMsg] = useState('')
  const [visualIdentity, setVisualIdentity] = useState(null) // { matchesOwner, identityLabel, confidence }
  const [errorMsg, setErrorMsg] = useState('')

  const videoRef = useRef(null)
  const fileInputRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)
  const prevFrameRef = useRef(null)
  const lastPresentRef = useRef(false)
  const absentStreakRef = useRef(0)
  const lastFaceCheckAtRef = useRef(0)
  const faceCheckingRef = useRef(false)
  const lastEmittedMatchRef = useRef(null)
  const eventCbRef = useRef(onPresenceEvent)

  useEffect(() => {
    eventCbRef.current = onPresenceEvent
  }, [onPresenceEvent])

  const captureAndVerifyFace = async (manual = false) => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || faceCheckingRef.current) return
    const now = Date.now()
    if (!manual && now - lastFaceCheckAtRef.current < 8500) return
    lastFaceCheckAtRef.current = now

    faceCheckingRef.current = true
    setFaceChecking(true)
    try {
      const snapCanvas = document.createElement('canvas')
      snapCanvas.width = 240
      snapCanvas.height = 180
      const sctx = snapCanvas.getContext('2d')
      if (!sctx) return
      sctx.drawImage(video, 0, 0, 240, 180)
      const imageBase64 = snapCanvas.toDataURL('image/jpeg', 0.72)

      const res = await fetch('/api/camera/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64 }),
      })
      const data = await res.json().catch(() => null)
      if (data?.ok) {
        const matchObj = {
          matchesOwner: Boolean(data.matchesOwner),
          identityLabel: data.identityLabel || (data.matchesOwner ? 'Panwar ji (Visual Face Match)' : 'Unknown Visitor'),
          confidence: Number(data.confidence || 0),
          summary: data.summary || '',
          mode: data.mode,
        }
        setVisualIdentity(matchObj)
        const nextMatchKey = `${matchObj.matchesOwner}`
        const identityChanged = lastEmittedMatchRef.current !== nextMatchKey
        lastEmittedMatchRef.current = nextMatchKey
        if (identityChanged || manual) {
          eventCbRef.current?.({
            active: true,
            personPresent: Boolean(data.personPresent ?? true),
            event: 'identified',
            visualMatch: matchObj,
          })
        }
      } else {
        setErrorMsg(data?.error || 'Face check endpoint unreachable.')
      }
    } catch {
      setErrorMsg('Camera face check network error.')
    } finally {
      faceCheckingRef.current = false
      setFaceChecking(false)
    }
  }

  const submitReferenceFaceUpdate = async ({ imageBase64 = '', reset = false }) => {
    if (!isOwnerAuthenticated || !ownerToken) {
      setErrorMsg('Face photo badalne ke liye pehle Owner Login (PIN / Phone Face) verify karein.')
      return
    }
    setErrorMsg('')
    setFaceMsg('')
    setFaceUpdating(true)
    try {
      const res = await fetch('/api/camera/update-ref', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-owner-token': ownerToken,
        },
        body: JSON.stringify({ imageBase64, reset }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Face photo update nahi ho paya.')
        return
      }
      setFaceMsg(data.message || 'Owner face photo update ho gaya!')
      lastEmittedMatchRef.current = null
      if (status === 'active') {
        lastFaceCheckAtRef.current = 0
        setTimeout(() => captureAndVerifyFace(true), 250)
      }
    } catch {
      setErrorMsg('Face update request fail ho gayi.')
    } finally {
      setFaceUpdating(false)
    }
  }

  const handleCaptureNewOwnerFace = () => {
    const video = videoRef.current
    if (!video || video.readyState < 2) {
      setErrorMsg('Pehle Camera On kijiye ya Photo Upload use karein.')
      return
    }
    const c = document.createElement('canvas')
    c.width = 480
    c.height = 360
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, 480, 360)
    submitReferenceFaceUpdate({ imageBase64: c.toDataURL('image/jpeg', 0.85) })
  }

  const handleUploadOwnerFace = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, 512 / Math.max(img.width || 1, img.height || 1))
        const c = document.createElement('canvas')
        c.width = Math.max(120, Math.round(img.width * scale))
        c.height = Math.max(120, Math.round(img.height * scale))
        const ctx = c.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, c.width, c.height)
        submitReferenceFaceUpdate({ imageBase64: c.toDataURL('image/jpeg', 0.85) })
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  }

  const stopCamera = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    prevFrameRef.current = null
    const wasPresent = lastPresentRef.current
    lastPresentRef.current = false
    absentStreakRef.current = 0
    lastEmittedMatchRef.current = null
    setPersonPresent(false)
    setVisualIdentity(null)
    setStatus('inactive')
    if (wasPresent) {
      eventCbRef.current?.({ active: false, personPresent: false, event: 'left' })
    }
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const startCamera = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      setErrorMsg('Camera API requires HTTPS or localhost.')
      return
    }
    setErrorMsg('')
    setStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setStatus('active')

      const nativeFaceDetector =
        typeof window !== 'undefined' && 'FaceDetector' in window
          ? new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 })
          : null
      setDetectorKind(nativeFaceDetector ? 'FaceDetector' : 'Presence')

      const offCanvas = document.createElement('canvas')
      offCanvas.width = 64
      offCanvas.height = 48
      const ctx = offCanvas.getContext('2d', { willReadFrequently: true })

      timerRef.current = setInterval(async () => {
        const video = videoRef.current
        if (!video || video.readyState < 2) return

        let detectedNow = false
        if (nativeFaceDetector) {
          try {
            const faces = await nativeFaceDetector.detect(video)
            if (Array.isArray(faces) && faces.length > 0) detectedNow = true
          } catch {}
        }

        if (!detectedNow && ctx) {
          ctx.drawImage(video, 0, 0, 64, 48)
          const imgData = ctx.getImageData(0, 0, 64, 48).data
          let skinTonePixels = 0
          let motionPixels = 0
          let centerLitPixels = 0
          const prev = prevFrameRef.current
          const currLuma = new Uint8Array(64 * 48)

          for (let i = 0, p = 0; i < imgData.length; i += 4, p++) {
            const r = imgData[i]
            const g = imgData[i + 1]
            const b = imgData[i + 2]
            const luma = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
            currLuma[p] = luma

            const x = p % 64
            const y = (p - x) / 64
            const inCenter = x >= 14 && x <= 50 && y >= 6 && y <= 42
            if (inCenter && luma > 45) centerLitPixels++
            if (inCenter && r > 75 && g > 40 && b > 25 && r > g && r > b && Math.abs(r - g) > 12) {
              skinTonePixels++
            }
            if (prev && Math.abs(luma - prev[p]) > 18) motionPixels++
          }
          prevFrameRef.current = currLuma
          detectedNow = (skinTonePixels >= 42 && centerLitPixels > 120) || motionPixels >= 65
        }

        if (detectedNow) {
          absentStreakRef.current = 0
          if (!lastPresentRef.current) {
            lastPresentRef.current = true
            setPersonPresent(true)
            eventCbRef.current?.({ active: true, personPresent: true, event: 'entered' })
            // Wait 650ms so camera auto-exposure settles before capturing snapshot
            setTimeout(() => captureAndVerifyFace(false), 650)
          } else if (Date.now() - lastFaceCheckAtRef.current >= 9000) {
            // Re-verify live every ~9s so switching to another person updates identity immediately
            captureAndVerifyFace(false)
          }
        } else if (lastPresentRef.current) {
          absentStreakRef.current += 1
          if (absentStreakRef.current >= 4) {
            lastPresentRef.current = false
            lastEmittedMatchRef.current = null
            setPersonPresent(false)
            setVisualIdentity(null)
            eventCbRef.current?.({ active: true, personPresent: false, event: 'left' })
          }
        }
      }, 900)
    } catch (err) {
      setStatus(err?.name === 'NotAllowedError' ? 'denied' : 'unsupported')
      setErrorMsg('Camera permission denied ya device par camera uplabdh nahi hai.')
    }
  }

  return (
    <div className="px-3 py-2 border-b border-paper-200 dark:border-white/10 bg-paper-50/90 dark:bg-white/[0.02] space-y-1.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] border ${
              status === 'active'
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-500 dark:text-emerald-300'
                : 'border-paper-200 dark:border-white/10 text-ink-400'
            }`}
          >
            <Eye size={10} />
            <span>{status === 'active' ? `Cam Active (${detectorKind})` : 'Camera Inactive'}</span>
          </span>

          {status === 'active' && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] ${
                visualIdentity?.matchesOwner
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/40'
                  : personPresent
                    ? 'bg-sky-500/15 text-sky-400 border border-sky-400/30'
                    : 'bg-amber-500/15 text-amber-400 border border-amber-400/30'
              }`}
            >
              {personPresent ? <UserCheck size={10} /> : <UserX size={10} />}
              <span>
                {visualIdentity
                  ? visualIdentity.identityLabel
                  : personPresent
                    ? 'Person Detected'
                    : 'Frame Empty'}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {status === 'active' && (
            <button
              type="button"
              onClick={() => captureAndVerifyFace(true)}
              disabled={faceChecking}
              className="focus-ring inline-flex items-center gap-1 px-2 h-6 rounded-lg border border-violet-400/40 bg-violet-500/15 text-violet-400 font-mono text-[9.5px] font-semibold disabled:opacity-60"
            >
              <ScanFace size={11} />
              <span>{faceChecking ? 'Checking...' : 'Check Face'}</span>
            </button>
          )}

          {status === 'active' ? (
            <button
              type="button"
              onClick={stopCamera}
              className="focus-ring inline-flex items-center gap-1 px-2.5 h-6 rounded-lg bg-rose-500 text-white font-mono text-[10px] font-semibold"
            >
              <CameraOff size={11} />
              <span>Camera Off</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              disabled={status === 'requesting'}
              className="focus-ring inline-flex items-center gap-1 px-2.5 h-6 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-500 dark:text-sky-300 font-mono text-[10px] font-semibold hover:bg-sky-500/25 disabled:opacity-60"
            >
              <Camera size={11} />
              <span>{status === 'requesting' ? 'Starting...' : 'Enable Camera'}</span>
            </button>
          )}
        </div>
      </div>

      {status === 'active' && (
        <div className="flex items-center gap-2.5">
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className="w-20 h-14 rounded-lg object-cover border border-sky-400/40 bg-black shrink-0 -scale-x-100"
          />
          <p className="font-mono text-[9.5px] text-ink-500 dark:text-slate-400 leading-snug">
            <ShieldAlert size={10} className="inline mr-1 text-emerald-400" />
            {visualIdentity?.summary
              ? `${visualIdentity.summary} (${Math.round((visualIdentity.confidence || 0) * 100)}%)`
              : 'Live face match har ~9 sec mein re-check hota hai (0 frames saved). Private data ke liye PIN / Phone Face zaroori hai.'}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadOwnerFace}
          className="hidden"
        />
        {isOwnerAuthenticated ? (
          <>
            {status === 'active' && (
              <button
                type="button"
                disabled={faceUpdating}
                onClick={handleCaptureNewOwnerFace}
                className="focus-ring inline-flex items-center gap-1 px-2 h-6 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 font-mono text-[9.5px] font-semibold disabled:opacity-60"
              >
                <RefreshCw size={10} className={faceUpdating ? 'animate-spin' : ''} />
                <span>{faceUpdating ? 'Saving...' : 'Use Live Face as Owner'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={faceUpdating}
              onClick={() => fileInputRef.current?.click()}
              className="focus-ring inline-flex items-center gap-1 px-2 h-6 rounded-lg border border-sky-400/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 font-mono text-[9.5px] font-semibold disabled:opacity-60"
            >
              <Upload size={10} />
              <span>Change Face Photo</span>
            </button>
            <button
              type="button"
              disabled={faceUpdating}
              onClick={() => submitReferenceFaceUpdate({ reset: true })}
              title="Default Owner Photo restore karein"
              className="focus-ring inline-flex items-center gap-1 px-2 h-6 rounded-lg border border-paper-200 dark:border-white/15 text-ink-500 dark:text-slate-300 font-mono text-[9.5px] disabled:opacity-60"
            >
              <RotateCcw size={10} />
              <span>Reset</span>
            </button>
          </>
        ) : (
          <p className="font-mono text-[9px] text-ink-400 dark:text-slate-400">
            Face photo badalne ke liye upar Login se PIN ya Phone Face Passkey verify karein.
          </p>
        )}
      </div>

      {faceMsg && <p className="font-mono text-[10px] text-emerald-400">{faceMsg}</p>}
      {errorMsg && <p className="font-mono text-[10px] text-rose-400">{errorMsg}</p>}
    </div>
  )
}

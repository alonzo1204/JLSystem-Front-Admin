import {
  Component,
  ViewChild,
  OnDestroy,
  TemplateRef,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ZXingScannerComponent, ZXingScannerModule } from '@zxing/ngx-scanner';
import {
  NgbModal,
  NgbModalModule,
  NgbModalRef,
} from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';

import { EntryPassService } from '../../core/services/entry-pass.service';
import { EventService } from '../../core/services/event.service';

type BannerKind = 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-qr-validation',
  standalone: true,
  imports: [CommonModule, FormsModule, ZXingScannerModule, NgbModalModule],
  templateUrl: './qr-validation.component.html',
  styleUrls: ['./qr-validation.component.scss'],
})
export class QrValidationComponent implements OnInit, OnDestroy {
  @ViewChild('scanner', { static: false }) scanner!: ZXingScannerComponent;
  @ViewChild('feedbackModal', { static: true }) feedbackModal!: TemplateRef<any>;

  // Cámaras
  devices: MediaDeviceInfo[] = [];
  currentDevice?: MediaDeviceInfo;
  hasPermission: boolean | null = null;

  // Linterna
  torchEnabled = false;
  torchSupported = false;

  // Validación manual
  manualCode = '';
  validating = false;

  // Sonido
  soundEnabled = true;
  private audioMap: Record<BannerKind, HTMLAudioElement> = {
    success: new Audio('assets/sfx/success.wav'),
    warning: new Audio('assets/sfx/warning.wav'),
    danger: new Audio('assets/sfx/error.wav'),
  };

  // Modal feedback
  private feedbackRef?: NgbModalRef;
  private autocloseTimer: any = null;
  private readonly autoCloseMs = 7000;

  modalTitle = '';
  modalMsg = '';
  modalBgClass = 'bg-success text-white';

  // Evento resuelto localmente
  eventName = '';
  eventImage = '';

  // Lista completa de eventos del sistema
  allEvents: any[] = [];

  // Anti relectura
  private lastScanMs = 0;
  private readonly throttleMs = 1500;

  constructor(
    private entryPass: EntryPassService,
    private eventService: EventService,
    private modal: NgbModal
  ) {
    Object.values(this.audioMap).forEach((a) => {
      a.preload = 'auto';
      a.volume = 1.0;
    });
  }

  async ngOnInit() {
    // Cargar todos los eventos del sistema
    this.eventService.getEventList().subscribe((res: any) => {
      this.allEvents = res?.data ?? res ?? [];
    });
  }

  ngOnDestroy(): void {
    this.torchEnabled = false;
    this.closeFeedback();
  }

  // ────────────── Resolver evento por el prefijo del QR
  private resolveEventLocally(code: string) {
    if (!code) return null;

    const parts = code.split('-');
    if (parts.length < 3) return null;

    // prefijo = EVT-XXXXX
    const eventCode = parts.slice(0, 2).join('-');

    return this.allEvents.find((e) => e.eventCode === eventCode) || null;
  }

  // ────────────── ZXing events
  onPermissionResponse(granted: boolean) {
    this.hasPermission = granted;
    if (!granted)
      this.flash(
        'danger',
        'Permiso denegado',
        'Activa la cámara para escanear.'
      );
  }

  async onCamerasFound(devs: MediaDeviceInfo[]) {
    this.devices = devs || [];
    const back = this.devices.find((d) =>
      /back|rear|environment/i.test(d.label)
    );
    this.currentDevice = back || this.devices[0];
    await this.checkTorchSupport(this.currentDevice?.deviceId);
  }

  onCamerasNotFound() {
    this.devices = [];
    this.flash('danger', 'Sin cámaras', 'No se encontraron cámaras en el dispositivo.');
  }

  onDeviceChange(deviceId: string) {
    this.currentDevice = this.devices.find((d) => d.deviceId === deviceId);
    this.checkTorchSupport(deviceId);
    this.torchEnabled = false;
  }

  // ────────────── Linterna
  async checkTorchSupport(deviceId?: string) {
    this.torchSupported = false;
    if (!deviceId || !navigator.mediaDevices?.getUserMedia) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } },
      });
      const track = stream.getVideoTracks()[0];
      const caps: any =
        typeof track.getCapabilities === 'function'
          ? track.getCapabilities()
          : {};
      this.torchSupported = !!caps.torch;
      track.stop();
    } catch {
      this.torchSupported = false;
    }
  }

  toggleTorch() {
    if (!this.torchSupported) return;
    this.torchEnabled = !this.torchEnabled;
  }

  // ────────────── Escaneo
  async onScanSuccess(text: string) {
    const now = Date.now();
    if (now - this.lastScanMs < this.throttleMs) return;
    this.lastScanMs = now;

    const code = (text || '').trim();
    if (!code) return;

    await this.validateCode(code);
  }

  // ────────────── Validación + evento local
  async validateCode(codeFromScan?: string) {
    const code = (codeFromScan ?? this.manualCode ?? '').trim();
    if (!code) {
      this.flash('warning', 'Código vacío', 'Ingresa o escanea un código válido.');
      return;
    }

    this.validating = true;
    try {
      // 🔥 Resolver el evento localmente ANTES del backend
      const ev = this.resolveEventLocally(code);
      this.eventName = ev?.name ?? '';
      this.eventImage = ev?.imageUrl ?? '';

      // 1) status
      const st = await firstValueFrom(this.entryPass.status(code));

      if (!st.ok) {
        this.flash('danger', 'QR inválido', 'El código no existe.');
        return;
      }

      if (st.status === 'USED') {
        const when = st.usedAt ? new Date(st.usedAt).toLocaleString() : '';
        this.flash('warning', 'QR ya usado', when ? `Usado el ${when}.` : 'Ya fue canjeado.');
        return;
      }

      // 2) redeem
      const res = await firstValueFrom(this.entryPass.redeem(code));
      const when = new Date(res.usedAt).toLocaleString();

      this.flash('success', '¡Validación exitosa!', `Marcado como usado — ${when}`);

      this.manualCode = '';
    } catch (err: any) {
      const msg = err?.error?.message || 'Error validando el QR.';
      this.flash('danger', 'Error', msg);
    } finally {
      this.validating = false;
    }
  }

  // ────────────── Modal helper
  private flash(kind: BannerKind, title: string, msg: string) {
    this.modalBgClass =
      kind === 'success'
        ? 'bg-success text-white'
        : kind === 'warning'
        ? 'bg-warning text-dark'
        : 'bg-danger text-white';

    this.modalTitle = title;
    this.modalMsg = msg;

    this.closeFeedback();
    this.playSound(kind);

    try {
      navigator.vibrate?.(
        kind === 'success'
          ? 40
          : kind === 'warning'
          ? 60
          : ([30, 30, 30] as any)
      );
    } catch {}

    this.feedbackRef = this.modal.open(this.feedbackModal, {
      centered: true,
      backdrop: 'static',
      keyboard: true,
    });

    this.feedbackRef.result.finally(() => this.clearTimer());

    this.autocloseTimer = window.setTimeout(() => {
      this.feedbackRef?.close();
      this.clearTimer();
    }, this.autoCloseMs);
  }

  closeFeedback(): void {
    try {
      this.feedbackRef?.close();
    } catch {}
    try {
      this.feedbackRef?.dismiss();
    } catch {}
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.autocloseTimer) {
      clearTimeout(this.autocloseTimer);
      this.autocloseTimer = null;
    }
  }

  private playSound(kind: BannerKind) {
    if (!this.soundEnabled) return;
    const el = this.audioMap[kind];
    if (!el) return;

    try {
      el.currentTime = 0;
      el.play().catch(() => {});
    } catch {}
  }
}

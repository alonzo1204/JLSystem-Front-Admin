import { Component, Input, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { interval, Subscription } from "rxjs";

import { CampaignService } from "@core/services/campaign.service";
import { CampaignParticipant } from "@/app/models/campaign.model";
import {
  CampaignProgress,
  CampaignLog,
} from "@/app/models/campaign.model";
import { NgbActiveModal } from "@ng-bootstrap/ng-bootstrap";

@Component({
  selector: "app-email-campaign-monitor",
  standalone: true,
  imports: [CommonModule],
  templateUrl: './email-campaign-monitor.component.html',
  styleUrls: ['./email-campaign-monitor.component.scss']
})
export class EmailCampaignMonitorComponent implements OnInit, OnDestroy {

  @Input()
  eventId!: number;

  loading = false;

  campaign: CampaignProgress | null = null;

  logs: CampaignLog[] = [];

  participants: CampaignParticipant[] = [];

  private polling?: Subscription;

  constructor(
    private campaignService: CampaignService,
    public activeModal: NgbActiveModal
  ) { }

  /** Si ya hay una campaña en marcha, también tras un reinicio, la muestra */
  ngOnInit(): void {

    this.campaignService.getProgress().subscribe({

      next: (res) => {

        if (res.data?.running) this.startPolling();

      },

      error: console.error

    });

  }

  startCampaign() {

    if (!this.eventId) return;

    this.loading = true;

    this.campaignService.start(this.eventId).subscribe({

      next: () => {

        this.startPolling();

      },

      error: (err) => {

        console.error(err);

        this.loading = false;

        alert(
          err?.error?.error ||
          err?.error?.message ||
          "No se pudo iniciar la campaña."
        );

      }

    });

  }

  startPolling() {

    this.stopPolling();

    this.loadProgress();

    this.polling = interval(1000).subscribe(() => {

      this.loadProgress();

    });

  }

  loadProgress() {

    this.campaignService.getProgress().subscribe({

      next: (res) => {

        if (!res.data) {

          return;

        }

        this.campaign = res.data;

        this.logs = [...res.data.logs].reverse();

        this.participants = [...res.data.participants];

        this.loading = false;

        if (

          res.data.status === "FINISHED" ||

          res.data.status === "CANCELLED"

        ) {

          this.stopPolling();

        }

      },

      error: console.error

    });

  }

  pause() {

    this.campaignService.pause().subscribe();

  }

  resume() {

    this.campaignService.resume().subscribe();

  }

  cancel() {

    this.campaignService.cancel().subscribe();

  }

  stopPolling() {

    if (this.polling) {

      this.polling.unsubscribe();

      this.polling = undefined;

    }

  }

  ngOnDestroy(): void {

    this.stopPolling();

  }

  close(): void {

    this.stopPolling();

    this.activeModal.close();

  }

}
import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import Chart from "chart.js/auto";
import { RouterLink } from "@angular/router";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { NgForOf, NgIf } from "@angular/common";

@Component({
  selector: "app-soat",
  templateUrl: "soat.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [RouterLink, NgbCollapseModule, NgIf, NgForOf],
})
export class SoatComponent implements OnInit, OnDestroy {
  ngOnInit() {}
  ngOnDestroy() {}
}

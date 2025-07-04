import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import Chart from "chart.js/auto";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";

@Component({
  selector: "app-soat",
  templateUrl: "soat.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [NgbCollapseModule, FooterComponent, HeaderComponent],
})
export class SoatComponent implements OnInit, OnDestroy {
  ngOnInit() {}
  ngOnDestroy() {}
}

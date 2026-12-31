import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TESTING_PROVIDERS } from "@/app/testing-providers";

import { HorizontalLayoutComponent } from './horizontal-layout.component'

describe('HorizontalLayoutComponent', () => {
  let component: HorizontalLayoutComponent
  let fixture: ComponentFixture<HorizontalLayoutComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HorizontalLayoutComponent],
      providers: TESTING_PROVIDERS,
    }).compileComponents()

    fixture = TestBed.createComponent(HorizontalLayoutComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
})

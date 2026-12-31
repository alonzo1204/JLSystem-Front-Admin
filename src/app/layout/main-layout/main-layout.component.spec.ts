import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TESTING_PROVIDERS } from "@/app/testing-providers";

import { MainLayoutComponent } from './main-layout.component'

describe('MainLayoutComponent', () => {
  let component: MainLayoutComponent
  let fixture: ComponentFixture<MainLayoutComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: TESTING_PROVIDERS,
    }).compileComponents()

    fixture = TestBed.createComponent(MainLayoutComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
})

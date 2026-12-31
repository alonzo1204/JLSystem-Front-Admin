import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TESTING_PROVIDERS } from "@/app/testing-providers";

import { SidebarComponent } from './sidebar.component'

describe('SidebarComponent', () => {
  let component: SidebarComponent
  let fixture: ComponentFixture<SidebarComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: TESTING_PROVIDERS,
    }).compileComponents()

    fixture = TestBed.createComponent(SidebarComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('muestra los enlaces de administrador con un token base64url', () => {
    const previous = localStorage.getItem('token')
    // Este nombre hace que el token lleve "-" y "_", que atob no entiende
    const bytes = new TextEncoder().encode(
      JSON.stringify({ role: 'admin', name: 'ñandú??>>ÿÿ~~~???' })
    )
    const payload = btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    expect(payload).toMatch(/[-_]/)
    localStorage.setItem('token', `x.${payload}.x`)

    component.initMenu()

    expect(component.menuItems.map((item) => item.key)).toContain(
      'subscription-benefits'
    )
    if (previous === null) localStorage.removeItem('token')
    else localStorage.setItem('token', previous)
  })
})

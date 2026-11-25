import { ChangeDetectorRef, Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { ApplicationBrandingService } from '../../../services/MasterDataService/application-branding.service';
import {
  HeaderMenuRecord,
  HeaderMenuResponse,
  HeaderMenuService,
} from '../../../services/MasterDataService/header-menu.service';
import { ToastrService } from 'ngx-toastr';

interface HeaderMenuItem extends HeaderMenuRecord {
  children: HeaderMenuItem[];
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit {
  username = 'Vinay';
  headerImage: string | null = null;
  mainMenus: HeaderMenuItem[] = [];
  moreMenus: HeaderMenuItem[] = [];
  openMenuIds = new Set<number>();
  @Output() toggle = new EventEmitter<void>();
  constructor(
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly brandingService: ApplicationBrandingService,
    private readonly headerMenuService: HeaderMenuService,
    private readonly toastr: ToastrService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.brandingService.branding$.subscribe(settings => {
      this.headerImage = settings.headerImage;
      this.cdr.markForCheck();
    });
    this.brandingService.load();
  }

  ngOnInit(): void {
    this.loadHeaderMenu();
  }

  private loadHeaderMenu(): void {
    this.headerMenuService.fetchHeaderMenu().subscribe({
      next: (response: HeaderMenuResponse) => {
        if (response?.statusCode !== 200 || !Array.isArray(response.menuList)) {
          this.toastr.error(response?.statusMsg || 'Could not load the header menu.');
          return;
        }

        const items = new Map<number, HeaderMenuItem>(
          response.menuList.map(record => [
            record.id,
            { ...record, children: [] },
          ])
        );
        const roots: HeaderMenuItem[] = [];
        for (const item of items.values()) {
          if (item.parentId === null) {
            roots.push(item);
            continue;
          }
          const parent = items.get(item.parentId);
          if (parent) {
            parent.children.push(item);
          }
        }

        const sortByOrder = (left: HeaderMenuItem, right: HeaderMenuItem) =>
          left.menuOrder - right.menuOrder || left.id - right.id;
        roots.sort(sortByOrder);
        for (const item of items.values()) {
          item.children.sort(sortByOrder);
        }
        this.mainMenus = roots.filter(item => item.placement !== 'more');
        this.moreMenus = roots.filter(item => item.placement === 'more');
        this.cdr.markForCheck();
      },
      error: error => {
        this.toastr.error(error?.error?.statusMsg || 'Could not load the header menu.');
      },
    });
  }

  toggleMenu(menuId: number): void {
    const openMenuIds = new Set(this.openMenuIds);
    if (openMenuIds.has(menuId)) {
      openMenuIds.delete(menuId);
    } else {
      openMenuIds.add(menuId);
    }
    this.openMenuIds = openMenuIds;
  }

  isMenuOpen(menuId: number): boolean {
    return this.openMenuIds.has(menuId);
  }

  profile(): void {
    console.log('Profile');
  }
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
  onToggle(): void {
    this.toggle.emit();
  }
}

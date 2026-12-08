export class UIProfileManager {
  apply(settings) {
    document.documentElement.lang=settings.language;
    document.documentElement.dataset.theme=settings.theme;
    document.documentElement.dataset.style=settings.style;
    document.documentElement.dataset.profile=settings.profile;
    document.documentElement.dataset.gesture=settings.gestureZone;
    const light=settings.theme==='light'||settings.theme==='auto'&&matchMedia('(prefers-color-scheme: light)').matches;
    document.querySelector('meta[name="theme-color"]').content=light?'#f2f2f7':'#000000';
  }
}

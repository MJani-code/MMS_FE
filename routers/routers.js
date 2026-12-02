//prettier-ignore
export const routers = [{
    icon: 'mdi-home-account',
    titleKey: 'nav.routers.lockers',
    to: '/admin/lockers'
  },
  // tasks management
  {
    icon: 'mdi-file-document',
    titleKey: 'nav.routers.tasks',
    to: '/admin/tasks'
  },
  // parts management
  {
    icon: 'mdi-tools',
    titleKey: 'nav.routers.parts',
    to: '/admin/parts'
  },
  {
    icon: 'mdi-file-document-alert-outline',
    titleKey: 'nav.routers.qualityCases',
    to: '/admin/quality-cases',
    permission: 17
  },
  // profile
  {
    icon: 'mdi-cog-outline',
    titleKey: 'nav.routers.profile',
    to: '/admin/profile'
  }
];

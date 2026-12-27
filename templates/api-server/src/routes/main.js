import packageJson from '../../package.json' with {type: 'json'};

export default (app, router) => {
  router.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => {
      const totalSeconds = Math.floor(process.uptime());
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      let uptime = `${packageJson.name} v${packageJson.version} Uptime`;
      if (days) {
        uptime += ` ${days}d`;
      }
      if (days || hours) {
        uptime += ` ${hours}h`;
      }
      if (days || hours || minutes) {
        uptime += ` ${minutes}m`;
      }
      uptime += ` ${seconds}s`;
      const now = new Date();
      const timeZoneOffset = -now.getTimezoneOffset();
      const offsetSign = timeZoneOffset >= 0 ? '+' : '-';
      const offsetMinutes = Math.abs(timeZoneOffset);
      const offsetHours = String(Math.floor(offsetMinutes / 60)).padStart(
        2,
        '0',
      );
      const offsetRemainingMinutes = String(offsetMinutes % 60).padStart(
        2,
        '0',
      );
      return (
        `${uptime}\n` +
        `Server time ${now.toLocaleTimeString()} ` +
        `GMT${offsetSign}${offsetHours}${offsetRemainingMinutes}`
      );
    },
  });
};

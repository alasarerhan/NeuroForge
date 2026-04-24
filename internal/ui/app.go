package ui

import (
	"context"
	"log"

	"github.com/wailsapp/wails/v2/pkg/runtime"
	"neuroforge/internal/core"
)

type DesktopApp struct {
	SessionAPI    *SessionAPI
	RulesAPI      *RulesAPI
	ScheduleAPI   *ScheduleAPI
	ProtectionAPI *ProtectionAPI
	LimitsAPI     *LimitsAPI
	ExceptionsAPI *ExceptionsAPI
	AnalyticsAPI  *AnalyticsAPI
	IntegrityAPI  *IntegrityAPI
	SystemAPI     *SystemAPI

	mgr   *core.Manager
	bus   *core.EventBus
	store *core.Store

	ctx    context.Context
	cancel context.CancelFunc
}

func NewDesktopApp(mgr *core.Manager, bus *core.EventBus, store *core.Store) *DesktopApp {
	return &DesktopApp{
		SessionAPI:    &SessionAPI{mgr: mgr},
		RulesAPI:      &RulesAPI{mgr: mgr},
		ScheduleAPI:   &ScheduleAPI{mgr: mgr},
		ProtectionAPI: &ProtectionAPI{mgr: mgr},
		LimitsAPI:     &LimitsAPI{mgr: mgr},
		ExceptionsAPI: &ExceptionsAPI{mgr: mgr},
		AnalyticsAPI:  &AnalyticsAPI{mgr: mgr},
		IntegrityAPI:  &IntegrityAPI{mgr: mgr},
		SystemAPI:     &SystemAPI{},
		mgr:           mgr,
		bus:           bus,
		store:         store,
	}
}

func (d *DesktopApp) Startup(ctx context.Context) {
	d.ctx, d.cancel = context.WithCancel(ctx)
	go d.streamEvents()
}

func (d *DesktopApp) BeforeClose(ctx context.Context) bool {
	if d.mgr == nil {
		return false
	}
	if d.mgr.ShouldCloseToTray(context.Background()) {
		runtime.WindowHide(ctx)
		runtime.EventsEmit(ctx, "integrity:window_hidden", map[string]any{"at": "now"})
		return true
	}
	return false
}

func (d *DesktopApp) ShowWindow() {
	if d.ctx == nil {
		return
	}
	runtime.WindowShow(d.ctx)
}

func (d *DesktopApp) Shutdown() {
	if d.cancel != nil {
		d.cancel()
	}
	if d.mgr != nil {
		d.mgr.Shutdown(context.Background())
	}
	if d.store != nil {
		if err := d.store.Close(); err != nil {
			log.Printf("store close failed: %v", err)
		}
	}
}

func (d *DesktopApp) streamEvents() {
	if d.ctx == nil || d.bus == nil {
		return
	}
	ch := d.bus.Subscribe()
	defer d.bus.Unsubscribe(ch)

	for {
		select {
		case <-d.ctx.Done():
			return
		case ev, ok := <-ch:
			if !ok {
				return
			}
			runtime.EventsEmit(d.ctx, ev.Name, ev.Payload)
		}
	}
}

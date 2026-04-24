package main

import (
	"context"
	"embed"
	"log"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/mac"
	"neuroforge/internal/core"
	"neuroforge/internal/ui"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	ctx := context.Background()

	store, err := core.OpenStore(ctx, core.DataRoot())
	if err != nil {
		log.Fatal(err)
	}

	bus := core.NewEventBus()
	blocker := core.NewPlatformBlocker(core.DataRoot())
	mgr := core.NewManager(store, bus, blocker)
	if err := mgr.Start(ctx); err != nil {
		log.Fatal(err)
	}

	nfApp := ui.NewDesktopApp(mgr, bus, store)

	err = wails.Run(&options.App{
		Title:             "NeuroForge",
		Width:             1280,
		Height:            820,
		MinWidth:          960,
		MinHeight:         640,
		DisableResize:     false,
		HideWindowOnClose: true,
		WindowStartState:  options.Normal,
		Mac: &mac.Options{
			DisableZoom: false,
			Preferences: &mac.Preferences{
				FullscreenEnabled: mac.Enabled,
			},
		},
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId: "com.neuroforge.desktop",
			OnSecondInstanceLaunch: func(options.SecondInstanceData) {
				nfApp.ShowWindow()
			},
		},
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		OnStartup:     nfApp.Startup,
		OnBeforeClose: nfApp.BeforeClose,
		OnShutdown: func(ctx context.Context) {
			nfApp.Shutdown()
		},
		Bind: []interface{}{
			nfApp.SessionAPI,
			nfApp.RulesAPI,
			nfApp.ScheduleAPI,
			nfApp.ProtectionAPI,
			nfApp.LimitsAPI,
			nfApp.ExceptionsAPI,
			nfApp.AnalyticsAPI,
			nfApp.IntegrityAPI,
			nfApp.SystemAPI,
		},
	})
	if err != nil {
		log.Fatal(err)
	}
}

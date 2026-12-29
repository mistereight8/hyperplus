// Nutria Fight Club da solo, per i Mac vecchi: una finestra con il gioco dentro, senza Hyper+.
// Objective-C apposta: niente librerie Swift da portarsi dietro, e solo chiamate che esistono gia' in macOS 10.12 Sierra.
// Niente rete, niente permessi. I progressi stanno nelle preferenze dell'app (li scrive solo.js).
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface Guscio : NSObject <NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler>
@property (strong) NSWindow *finestra;
@property (strong) WKWebView *web;
@property (strong) id sveglia;
@property (assign) BOOL prova;
@property (assign) int giri;
@end

static NSString *testo(id o) {
    NSData *d = [NSJSONSerialization dataWithJSONObject:o options:0 error:nil];
    return d ? [[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding] : @"null";
}

@implementation Guscio

- (void)menu {
    NSMenu *barra = [NSMenu new];
    NSMenuItem *a = [NSMenuItem new], *b = [NSMenuItem new];
    NSMenu *app = [NSMenu new], *fin = [[NSMenu alloc] initWithTitle:@"Finestra"];
    [app addItemWithTitle:@"Nascondi" action:@selector(hide:) keyEquivalent:@"h"];
    [app addItem:[NSMenuItem separatorItem]];
    [app addItemWithTitle:@"Esci da Nutria Fight Club" action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenuItem *pieno = [fin addItemWithTitle:@"Schermo intero" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    pieno.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagControl;
    [fin addItemWithTitle:@"Riduci" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [fin addItemWithTitle:@"Chiudi" action:@selector(performClose:) keyEquivalent:@"w"];
    a.submenu = app; b.submenu = fin;
    [barra addItem:a]; [barra addItem:b];
    NSApp.mainMenu = barra;
}

// Il gioco usa il motore di Safari: su Sierra e High Sierra quello giusto arriva con Safari 12
- (void)controllaSafari {
    NSOperatingSystemVersion v = [NSProcessInfo processInfo].operatingSystemVersion;
    if (v.majorVersion != 10 || v.minorVersion > 13) return;
    NSString *s = [NSBundle bundleWithPath:@"/Applications/Safari.app"].infoDictionary[@"CFBundleShortVersionString"];
    if (!s || s.integerValue >= 12) return;
    NSAlert *al = [NSAlert new];
    al.messageText = @"Prima aggiorna Safari";
    al.informativeText = [NSString stringWithFormat:@"Il gioco usa il motore di Safari, e questo Mac ha Safari %@. Serve la versione 12: App Store, Aggiornamenti. Su Sierra serve macOS 10.12.6.", s];
    [al addButtonWithTitle:@"Provo lo stesso"];
    [al addButtonWithTitle:@"Esci"];
    if ([al runModal] == NSAlertSecondButtonReturn) [NSApp terminate:nil];
}

- (void)applicationDidFinishLaunching:(NSNotification *)n {
    self.prova = [[NSProcessInfo processInfo].arguments containsObject:@"--prova"];
    [self menu];
    if (!self.prova) [self controllaSafari];
    NSURL *dir = [[NSBundle mainBundle] URLForResource:@"nfc" withExtension:nil];
    NSString *(^leggi)(NSString *) = ^NSString *(NSString *f) {
        return [NSString stringWithContentsOfURL:[[NSBundle mainBundle] URLForResource:f withExtension:nil] encoding:NSUTF8StringEncoding error:nil] ?: @"";
    };
    WKWebViewConfiguration *conf = [WKWebViewConfiguration new];
    conf.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
    // come in Hyper+: le immagini del gioco sono file locali, senza questo non passano alla scheda video
    if ([conf.preferences respondsToSelector:NSSelectorFromString(@"_setAllowFileAccessFromFileURLs:")]) [conf.preferences setValue:@YES forKey:@"allowFileAccessFromFileURLs"];
    NSString *salvato = self.prova ? @"{}" : ([[NSUserDefaults standardUserDefaults] stringForKey:@"progressi"] ?: @"{}");
    NSString *nome = [NSFullUserName() componentsSeparatedByString:@" "].firstObject;
    if (!nome.length) nome = @"Tu";
    NSString *dati = [NSString stringWithFormat:@"window.NFC_SOLO = { salvato: %@, nome: %@, prova: %@, lento: %@ };\n", testo(@[salvato]), testo(@[nome]), self.prova ? @"true" : @"false",
        [NSProcessInfo processInfo].processorCount <= 2 ? @"true" : @"false"];      // due soli nuclei (iMac 2009, Core 2 Duo): si parte gia' alleggeriti
    NSString *js = [@[dati, leggi(@"solo-elenco.js"), leggi(@"solo.js")] componentsJoinedByString:@"\n"];
    [conf.userContentController addUserScript:[[WKUserScript alloc] initWithSource:js injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    [conf.userContentController addScriptMessageHandler:self name:@"solo"];

    NSRect r = NSMakeRect(0, 0, 1280, 720), v = [NSScreen mainScreen].visibleFrame;
    if (v.size.width < 1300 || v.size.height < 760) { CGFloat k = MIN(v.size.width / 1300, v.size.height / 760); r.size = NSMakeSize(floor(1280 * k), floor(720 * k)); }
    self.web = [[WKWebView alloc] initWithFrame:r configuration:conf];
    self.web.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    self.finestra = [[NSWindow alloc] initWithContentRect:r styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
    self.finestra.title = @"Nutria Fight Club";
    self.finestra.backgroundColor = [NSColor blackColor];
    self.finestra.contentView = self.web;
    self.finestra.contentAspectRatio = NSMakeSize(16, 9);
    self.finestra.minSize = NSMakeSize(640, 360);
    self.finestra.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
    self.finestra.releasedWhenClosed = NO;
    self.finestra.delegate = self;
    [self.finestra center];
    [self.web loadFileURL:[dir URLByAppendingPathComponent:@"hyper-host.html"] allowingReadAccessToURL:dir];
    [NSApp activateIgnoringOtherApps:YES];
    [self.finestra makeKeyAndOrderFront:nil];
    [self.finestra makeFirstResponder:self.web];
    // a partita aperta lo schermo non si spegne
    self.sveglia = [[NSProcessInfo processInfo] beginActivityWithOptions:NSActivityUserInitiated | NSActivityIdleDisplaySleepDisabled reason:@"Nutria Fight Club"];
    if (self.prova) [NSTimer scheduledTimerWithTimeInterval:1.5 target:self selector:@selector(giro:) userInfo:nil repeats:YES];
}

- (void)userContentController:(WKUserContentController *)c didReceiveScriptMessage:(WKScriptMessage *)m {
    NSDictionary *o = m.body;
    if (![o isKindOfClass:[NSDictionary class]]) return;
    if ([o[@"t"] isEqual:@"salva"] && [o[@"v"] isKindOfClass:[NSString class]] && !self.prova) [[NSUserDefaults standardUserDefaults] setObject:o[@"v"] forKey:@"progressi"];
    if ([o[@"t"] isEqual:@"chiudi"]) [self.finestra performClose:nil];
}

- (void)windowWillClose:(NSNotification *)n { [NSApp terminate:nil]; }
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)a { return YES; }

// --prova (solo per la compilazione su GitHub): Invio ogni tanto fino all'incontro, poi dice com'e' andata
- (void)giro:(NSTimer *)t {
    self.giri++;
    [self.web evaluateJavaScript:@"NFC_SOLO.passo()" completionHandler:^(id r, NSError *e) {
        printf("PROVA %d %s\n", self.giri, [[NSString stringWithFormat:@"%@", r ?: e.localizedDescription] UTF8String]); fflush(stdout);
        BOOL fatto = [r isKindOfClass:[NSString class]] && [r hasPrefix:@"OK"];
        if (!fatto && self.giri < 90) return;
        [t invalidate];
        if (![self.web respondsToSelector:@selector(takeSnapshotWithConfiguration:completionHandler:)]) exit(fatto ? 0 : 1);
        if (@available(macOS 10.13, *)) [self.web takeSnapshotWithConfiguration:nil completionHandler:^(NSImage *i, NSError *e2) {
            NSData *d = i ? [[NSBitmapImageRep imageRepWithData:i.TIFFRepresentation] representationUsingType:NSBitmapImageFileTypeJPEG properties:@{}] : nil;
            [d writeToFile:@"/tmp/solo.jpg" atomically:YES];
            exit(fatto ? 0 : 1);
        }];
    }];
}
@end

int main(int n, const char **a) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        static Guscio *g; g = [Guscio new];
        app.delegate = g;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        [app run];
    }
    return 0;
}

#import "HPTry.h"
NSString *HPTry(void (NS_NOESCAPE ^block)(void)) {
    @try { block(); return nil; }
    @catch (NSException *e) { NSLog(@"Hyper+: %@ — %@", e.name, e.reason); return [NSString stringWithFormat:@"%@: %@", e.name, e.reason ?: @""]; }
}

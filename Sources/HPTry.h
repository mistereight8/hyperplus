#import <Foundation/Foundation.h>
/// Esegue il blocco; se il sistema solleva un'eccezione Objective-C (Swift non può intercettarla e l'app si chiuderebbe)
/// restituisce il motivo, altrimenti nil. Serve soprattutto per l'audio, che si comporta così quando cambia dispositivo.
NSString * _Nullable HPTry(void (NS_NOESCAPE ^ _Nonnull block)(void));

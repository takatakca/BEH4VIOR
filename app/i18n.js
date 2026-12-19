/*
 * BEH4VIOR page strings: English, French (Quebec) and Spanish.
 * Language: the parent's choice saved on this device, else the browser language.
 * t('key', {n: 3}) replaces {n}. Missing French falls back to English.
 * Nothing here is sent to the server.
 */
(function () {
  var KEY = 'beh4vior.lang';
  var S = {
    en: {
      title: 'Five Good Things',
      'nav.views': 'Views', 'nav.today': 'The five', 'nav.report': 'School sheet', 'nav.week': 'Days', 'nav.print': 'Print card',
      'nav.prev': 'Previous school day', 'nav.next': 'Next school day', 'lang.select': 'Language',
      'status.opening': 'Opening the saved days…',
      'main.placeholder': 'The five good things for the day show here, with a star for each one earned at school.',
      'face.happy': 'Good', 'face.ok': 'Needed reminders', 'face.sad': 'Hard time', 'face.missed': 'Did not get it',
      'today.none.h': 'No five set for {day} yet', 'today.none.p': 'Fill in the school sheet for the day before, then build the five from it.',
      'today.hint0': 'Each smiley from school fills a star. Five stars make 100%.', 'today.hint100': 'All five. A full day of good choices.',
      'today.hintN': '{n} of 5 marked so far. A smiley is 20%, a straight face is 10%.',
      'today.titleNamed': '{name}’s five good things', 'today.title': 'My five good things', 'today.pct': '{n} percent',
      'tag.fix': 'Catch up', 'tag.keep': 'Keep it up', 'goal.n': 'Goal {n}',
      'today.foot': 'Tap a face when the sheet comes home, or let the teacher tap it. The goal wording can be changed by typing on it.',
      'report.h': 'School sheet', 'report.note': 'Teacher’s note', 'report.noteFor': 'Note for {part}', 'report.proud': 'I am proud of', 'report.notes': 'Notes',
      'report.replace': 'Replace the five already set for {day}? Tap again', 'report.rebuild': 'Rebuild {day}’s five from this sheet', 'report.build': 'Build {day}’s five from this sheet',
      'report.foot': 'The five come from the hard moments on this sheet first, then from things that went wrong earlier in the week and are now going well.',
      'week.none.h': 'No days yet', 'week.none.p': 'Open School sheet and tap the faces from the first sheet that comes home.',
      'week.h': 'Days', 'week.fiveSet': 'Five set', 'week.sheetOnly': 'Sheet only', 'child.label': 'Child’s first name',
      'data.h': 'Your data', 'data.p': 'Everything saved for this account: the child’s first name and every day. Only you can see it.',
      'data.download': 'Download a copy', 'data.delete': 'Delete everything', 'data.confirm': 'Really delete every day and the name? This cannot be undone. Tap again', 'data.keep': 'Keep my data',
      'say.saved': 'Saved', 'say.nameFail': 'Could not save the name. Try again.',
      'say.signedOut': 'Your session ended. Open the page again to sign in; the last change was not saved.',
      'say.readOnly': 'You can look at this tracker but not change it. Ask the owner for Contributor access.',
      'say.saveFail': 'Could not save. Check the connection and make the change again.',
      'say.needFaces': 'Tap the faces from the sheet first, so there is something to build from.',
      'say.fewRated': 'Only {n} rated periods so far. Rate at least five to build a full set.',
      'say.deleting': 'Deleting…', 'say.deleted': 'Everything was deleted.',
      'say.deleteSignedOut': 'Your session ended. Open the page again to sign in, then delete again.', 'say.deleteFail': 'Nothing was deleted. Check the connection and try again.',
      'say.slow': 'The saved days can’t be reached yet. Still trying…', 'say.openFail': 'The saved days could not be opened. Close this page and open it again.',
      'closed.h': 'The tracker can’t be opened right now', 'signin.h': 'Sign in to open the tracker',
      'signin.p': 'BEH4VIOR uses your TAKATAK account. Your child’s sheets are visible only to you.', 'signin.btn': 'Sign in with TAKATAK',
      'store.signedInAs': 'Signed in as {name}', 'store.yourAccount': 'your TAKATAK account', 'store.signOut': 'Sign out',
      'store.unreachable': 'The saved sheets could not be reached. Try again in a minute.',
      'consent.h': "Before you start", 'consent.p1': "BEH4VIOR keeps your child’s first name and what you note about their days at school, to show you their tracker. Only you can see it.", 'consent.p2': "You can download a copy or delete everything at any time, in the Days tab. Deleting everything also withdraws your consent.", 'consent.link': "Read the privacy policy", 'consent.check': "I am this child’s parent or guardian, and I agree that BEH4VIOR keeps this information as described in the privacy policy.", 'consent.btn': "I agree, continue", 'consent.fail': "Your agreement could not be saved. Try again.", 'consent.needed': "Nothing was saved: your agreement is needed first. Open the page again.",
      'fold.title': 'Four-fold challenge maker — BEH4VIOR', 'fold.back': '← Back to daily tracker', 'fold.h': 'Four-fold challenge maker',
      'fold.note': 'One sheet, four equal panels, three smiley choices. Stored on this device only; not sent to BEH4VIOR or TAKATAK servers.',
      'fold.offlineBrand': 'BEH4VIOR — offline printable worksheet',
      'fold.offlineNote': 'This offline worksheet makes no network requests. Enter information only on a trusted device; local browser saving may be unavailable when opening an HTML file. Print or save as PDF before closing.',
      'fold.edit': 'Edit worksheet', 'fold.date': 'Date', 'fold.mode': 'Daily goals', 'fold.modeFour': '4 goals - 10/30/30/30', 'fold.modeThree': '3 goals - talk/listen/wait',
      'fold.name': 'Child’s first name', 'fold.namePh': 'First name', 'fold.previous': 'Previous day’s score, if known', 'fold.previousPh': 'out of 100', 'fold.motivation': 'Motivation message',
      'fold.goalsFour': 'Four challenges - 10 + 30 + 30 + 30 = 100 points', 'fold.goalsThree': 'Three challenges - each goal is one third of 100 points',
      'fold.helpFour': 'Choose a face for each goal. Goal 1 is Yes/No (0 or 10). Goals 2-4 earn 0, 15, or 30. A blank face is unscored.',
      'fold.helpThree': 'Choose a sad, straight, or happy face for every goal (0, half, or full points). All three goals count equally, with 100 as the maximum.',
      'fold.print': 'Print or save as PDF', 'fold.clear': 'Clear this day’s saved worksheet', 'fold.preview': 'Print preview', 'fold.paper': 'Four-fold printable worksheet',
      'fold.coverName': 'My name,', 'fold.coverNamed': '{name},', 'fold.coverLine': 'Today we make', 'fold.coverBig': 'better choices!',
      'fold.coverMsg': 'I can be kind, make good choices, and work on my goals at school.', 'fold.motivationH': 'My motivation', 'fold.motivationDefault': 'I can learn, try, and make better choices.',
      'fold.legendH': 'Scoring legend', 'fold.previousH': 'Previous day', 'fold.notScored': 'Not scored', 'fold.previousVal': '{n}% / 100',
      'fold.traceH': 'I can trace my name:', 'fold.traceLabel': 'Dotted name tracing practice', 'fold.trace': 'Trace {name}',
      'fold.challengesDay': 'My {day} challenges', 'fold.daily': 'daily', 'fold.score': 'My score:', 'fold.footer': 'Every better choice helps me learn and grow!',
      'fold.goal': 'Goal {n}', 'fold.goalText': 'Goal {n} text', 'fold.scoreGoal': 'Score goal {n}', 'fold.pts': '{n} pts', 'fold.points': '{n} points', 'fold.myGoal': 'My goal', 'fold.na': 'N/A',
      'fold.notYet': 'Not yet', 'fold.tried': 'I tried', 'fold.didIt': 'I did it', 'fold.choiceLabel': '{face}, goal {n}, {pts} points',
      'fold.legendHappy': 'I did it (full points)', 'fold.legendOkThree': 'I tried (half points)', 'fold.legendOkFour': 'I tried (half points on big goals)', 'fold.legendSad': 'Still working on it (0 points)',
      'fold.saved': 'Saved on this device only.', 'fold.saveFail': 'Could not save on this device. Print or save a PDF before closing.',
      'fold.noStorage': 'Browser storage is unavailable. You can still print, but changes may not be saved.',
      'fold.confirmMode': 'Switching the goal style replaces today’s goals and ratings. Continue?', 'fold.confirmClear': 'Clear this day’s locally saved worksheet?', 'fold.cleared': 'This day was cleared from this browser.'
    },
    fr: {
      title: 'Cinq bons coups',
      'nav.views': 'Vues', 'nav.today': 'Les cinq', 'nav.report': 'Feuille de l’école', 'nav.week': 'Jours', 'nav.print': 'Carte à imprimer',
      'nav.prev': 'Jour d’école précédent', 'nav.next': 'Jour d’école suivant', 'lang.select': 'Langue',
      'status.opening': 'Ouverture des jours enregistrés…',
      'main.placeholder': 'Les cinq bons coups du jour s’affichent ici, avec une étoile pour chacun gagné à l’école.',
      'face.happy': 'Bien', 'face.ok': 'Rappels nécessaires', 'face.sad': 'Moment difficile', 'face.missed': 'Ne l’a pas eu',
      'today.none.h': 'Pas encore de cinq pour {day}', 'today.none.p': 'Remplissez la feuille de l’école de la veille, puis construisez les cinq à partir d’elle.',
      'today.hint0': 'Chaque bonhomme sourire de l’école remplit une étoile. Cinq étoiles font 100 %.', 'today.hint100': 'Les cinq. Une journée complète de bons choix.',
      'today.hintN': '{n} sur 5 marqués jusqu’ici. Un sourire vaut 20 %, un visage neutre 10 %.',
      'today.titleNamed': 'Les cinq bons coups de {name}', 'today.title': 'Mes cinq bons coups', 'today.pct': '{n} pour cent',
      'tag.fix': 'À rattraper', 'tag.keep': 'On continue', 'goal.n': 'Objectif {n}',
      'today.foot': 'Touchez un visage quand la feuille arrive à la maison, ou laissez l’enseignante le faire. On peut changer le texte d’un objectif en tapant dessus.',
      'report.h': 'Feuille de l’école', 'report.note': 'Note de l’enseignante', 'report.noteFor': 'Note pour {part}', 'report.proud': 'Je suis fier ou fière de', 'report.notes': 'Notes',
      'report.replace': 'Remplacer les cinq déjà prévus pour {day} ? Touchez encore', 'report.rebuild': 'Refaire les cinq de {day} à partir de cette feuille', 'report.build': 'Construire les cinq de {day} à partir de cette feuille',
      'report.foot': 'Les cinq viennent d’abord des moments difficiles de cette feuille, puis de ce qui allait mal plus tôt dans la semaine et qui va bien maintenant.',
      'week.none.h': 'Pas encore de jours', 'week.none.p': 'Ouvrez Feuille de l’école et touchez les visages de la première feuille qui arrive à la maison.',
      'week.h': 'Jours', 'week.fiveSet': 'Cinq prévus', 'week.sheetOnly': 'Feuille seulement', 'child.label': 'Prénom de l’enfant',
      'data.h': 'Vos données', 'data.p': 'Tout ce qui est enregistré pour ce compte : le prénom de l’enfant et chaque journée. Personne d’autre que vous ne peut le voir.',
      'data.download': 'Télécharger une copie', 'data.delete': 'Tout supprimer', 'data.confirm': 'Vraiment supprimer toutes les journées et le prénom ? C’est définitif. Touchez encore', 'data.keep': 'Garder mes données',
      'say.saved': 'Enregistré', 'say.nameFail': 'Le prénom n’a pas pu être enregistré. Réessayez.',
      'say.signedOut': 'Votre session est terminée. Rouvrez la page pour vous connecter ; le dernier changement n’a pas été enregistré.',
      'say.readOnly': 'Vous pouvez consulter ce suivi sans le modifier. Demandez l’accès Contributeur au propriétaire.',
      'say.saveFail': 'Enregistrement impossible. Vérifiez la connexion et refaites le changement.',
      'say.needFaces': 'Touchez d’abord les visages de la feuille, pour avoir de quoi construire.',
      'say.fewRated': 'Seulement {n} périodes notées. Notez-en au moins cinq pour un ensemble complet.',
      'say.deleting': 'Suppression…', 'say.deleted': 'Tout a été supprimé.',
      'say.deleteSignedOut': 'Votre session est terminée. Rouvrez la page pour vous connecter, puis supprimez de nouveau.', 'say.deleteFail': 'Rien n’a été supprimé. Vérifiez la connexion et réessayez.',
      'say.slow': 'Les jours enregistrés sont encore inaccessibles. Nouvel essai en cours…', 'say.openFail': 'Les jours enregistrés n’ont pas pu être ouverts. Fermez cette page et rouvrez-la.',
      'closed.h': 'Le suivi ne peut pas être ouvert pour le moment', 'signin.h': 'Connectez-vous pour ouvrir le suivi',
      'signin.p': 'BEH4VIOR utilise votre compte TAKATAK. Les feuilles de votre enfant ne sont visibles que par vous.', 'signin.btn': 'Se connecter avec TAKATAK',
      'store.signedInAs': 'Connecté : {name}', 'store.yourAccount': 'votre compte TAKATAK', 'store.signOut': 'Se déconnecter',
      'store.unreachable': 'Les feuilles enregistrées sont inaccessibles. Réessayez dans une minute.',
      'consent.h': "Avant de commencer", 'consent.p1': "BEH4VIOR garde le prénom de votre enfant et ce que vous notez de ses journées à l’école, pour vous montrer son suivi. Personne d’autre que vous ne peut le voir.", 'consent.p2': "Vous pouvez télécharger une copie ou tout supprimer en tout temps, dans l’onglet Jours. Tout supprimer retire aussi votre consentement.", 'consent.link': "Lire la politique de confidentialité", 'consent.check': "Je suis le parent ou le tuteur de cet enfant, et j’accepte que BEH4VIOR garde ces renseignements comme le décrit la politique de confidentialité.", 'consent.btn': "J’accepte, continuer", 'consent.fail': "Votre accord n’a pas pu être enregistré. Réessayez.", 'consent.needed': "Rien n’a été enregistré : votre accord est nécessaire d’abord. Rouvrez la page.",
      'fold.title': 'Carte de défis en quatre — BEH4VIOR', 'fold.back': '← Retour au suivi quotidien', 'fold.h': 'Carte de défis en quatre',
      'fold.note': 'Une feuille, quatre panneaux égaux, trois visages au choix. Gardée sur cet appareil seulement ; rien n’est envoyé aux serveurs BEH4VIOR ou TAKATAK.',
      'fold.offlineBrand': 'BEH4VIOR — fiche imprimable hors ligne',
      'fold.offlineNote': 'Cette fiche hors ligne ne fait aucune requête réseau. N’entrez des renseignements que sur un appareil de confiance ; l’enregistrement dans le navigateur peut être indisponible en ouvrant un fichier HTML. Imprimez ou enregistrez en PDF avant de fermer.',
      'fold.edit': 'Modifier la fiche', 'fold.date': 'Date', 'fold.mode': 'Objectifs du jour', 'fold.modeFour': '4 objectifs - 10/30/30/30', 'fold.modeThree': '3 objectifs - parler/écouter/attendre',
      'fold.name': 'Prénom de l’enfant', 'fold.namePh': 'Prénom', 'fold.previous': 'Résultat de la veille, si connu', 'fold.previousPh': 'sur 100', 'fold.motivation': 'Message de motivation',
      'fold.goalsFour': 'Quatre défis - 10 + 30 + 30 + 30 = 100 points', 'fold.goalsThree': 'Trois défis - chaque objectif vaut un tiers de 100 points',
      'fold.helpFour': 'Choisissez un visage pour chaque objectif. L’objectif 1 est Oui/Non (0 ou 10). Les objectifs 2 à 4 valent 0, 15 ou 30. Sans visage, pas de points.',
      'fold.helpThree': 'Choisissez un visage triste, neutre ou content pour chaque objectif (0, la moitié ou tous les points). Les trois objectifs comptent également, 100 au maximum.',
      'fold.print': 'Imprimer ou enregistrer en PDF', 'fold.clear': 'Effacer la fiche enregistrée de ce jour', 'fold.preview': 'Aperçu avant impression', 'fold.paper': 'Fiche imprimable en quatre',
      'fold.coverName': 'Mon prénom,', 'fold.coverNamed': '{name},', 'fold.coverLine': 'Aujourd’hui, je fais', 'fold.coverBig': 'de meilleurs choix !',
      'fold.coverMsg': 'Je peux être gentil ou gentille, faire de bons choix et travailler mes objectifs à l’école.', 'fold.motivationH': 'Ma motivation', 'fold.motivationDefault': 'Je peux apprendre, essayer et faire de meilleurs choix.',
      'fold.legendH': 'Légende des points', 'fold.previousH': 'La veille', 'fold.notScored': 'Pas noté', 'fold.previousVal': '{n} % / 100',
      'fold.traceH': 'Je trace mon prénom :', 'fold.traceLabel': 'Pratique de traçage du prénom en pointillés', 'fold.trace': 'Tracer {name}',
      'fold.challengesDay': 'Mes défis du {day}', 'fold.daily': 'jour', 'fold.score': 'Mon résultat :', 'fold.footer': 'Chaque meilleur choix m’aide à apprendre et à grandir !',
      'fold.goal': 'Objectif {n}', 'fold.goalText': 'Texte de l’objectif {n}', 'fold.scoreGoal': 'Noter l’objectif {n}', 'fold.pts': '{n} pts', 'fold.points': '{n} points', 'fold.myGoal': 'Mon objectif', 'fold.na': 'S. O.',
      'fold.notYet': 'Pas encore', 'fold.tried': 'J’ai essayé', 'fold.didIt': 'J’ai réussi', 'fold.choiceLabel': '{face}, objectif {n}, {pts} points',
      'fold.legendHappy': 'J’ai réussi (tous les points)', 'fold.legendOkThree': 'J’ai essayé (la moitié des points)', 'fold.legendOkFour': 'J’ai essayé (la moitié des points sur les grands objectifs)', 'fold.legendSad': 'J’y travaille encore (0 point)',
      'fold.saved': 'Enregistré sur cet appareil seulement.', 'fold.saveFail': 'Enregistrement impossible sur cet appareil. Imprimez ou enregistrez un PDF avant de fermer.',
      'fold.noStorage': 'Le stockage du navigateur est indisponible. Vous pouvez imprimer, mais les changements risquent de ne pas être gardés.',
      'fold.confirmMode': 'Changer le style d’objectifs remplace les objectifs et les visages du jour. Continuer ?', 'fold.confirmClear': 'Effacer la fiche de ce jour enregistrée dans ce navigateur ?', 'fold.cleared': 'Ce jour a été effacé de ce navigateur.'
    },
    es: { 'title': "Cinco cosas buenas", 'nav.views': "Vistas", 'nav.today': "Las cinco", 'nav.report': "Hoja de la escuela", 'nav.week': "Días", 'nav.print': "Tarjeta para imprimir", 'nav.prev': "Día de escuela anterior", 'nav.next': "Día de escuela siguiente", 'lang.select': "Idioma", 'status.opening': "Abriendo los días guardados…", 'main.placeholder': "Aquí aparecen las cinco cosas buenas del día, con una estrella por cada una lograda en la escuela.", 'face.happy': "Bien", 'face.ok': "Necesitó recordatorios", 'face.sad': "Momento difícil", 'face.missed': "No lo tuvo", 'today.none.h': "Todavía no hay cinco para el {day}", 'today.none.p': "Llene la hoja de la escuela del día anterior y luego arme las cinco a partir de ella.", 'today.hint0': "Cada carita feliz de la escuela llena una estrella. Cinco estrellas son el 100 %.", 'today.hint100': "Las cinco. Un día completo de buenas decisiones.", 'today.hintN': "{n} de 5 marcadas hasta ahora. Una carita feliz vale 20 %, una carita seria 10 %.", 'today.titleNamed': "Las cinco cosas buenas de {name}", 'today.title': "Mis cinco cosas buenas", 'today.pct': "{n} por ciento", 'tag.fix': "Por mejorar", 'tag.keep': "Sigue así", 'goal.n': "Meta {n}", 'today.foot': "Toque una carita cuando la hoja llegue a casa, o deje que la maestra lo haga. Puede cambiar el texto de una meta escribiendo sobre él.", 'report.h': "Hoja de la escuela", 'report.note': "Nota de la maestra", 'report.noteFor': "Nota para {part}", 'report.proud': "Estoy orgulloso u orgullosa de", 'report.notes': "Notas", 'report.replace': "¿Reemplazar las cinco ya previstas para el {day}? Toque otra vez", 'report.rebuild': "Rehacer las cinco del {day} a partir de esta hoja", 'report.build': "Armar las cinco del {day} a partir de esta hoja", 'report.foot': "Las cinco salen primero de los momentos difíciles de esta hoja, y luego de lo que iba mal antes en la semana y ahora va bien.", 'week.none.h': "Todavía no hay días", 'week.none.p': "Abra Hoja de la escuela y toque las caritas de la primera hoja que llegue a casa.", 'week.h': "Días", 'week.fiveSet': "Cinco previstas", 'week.sheetOnly': "Solo la hoja", 'child.label': "Nombre del niño o la niña", 'data.h': "Sus datos", 'data.p': "Todo lo guardado para esta cuenta: el nombre del niño o la niña y cada día. Nadie más que usted puede verlo.", 'data.download': "Descargar una copia", 'data.delete': "Eliminar todo", 'data.confirm': "¿De verdad eliminar todos los días y el nombre? No se puede deshacer. Toque otra vez", 'data.keep': "Conservar mis datos", 'say.saved': "Guardado", 'say.nameFail': "No se pudo guardar el nombre. Inténtelo de nuevo.", 'say.signedOut': "Su sesión terminó. Abra la página de nuevo para iniciar sesión; el último cambio no se guardó.", 'say.readOnly': "Puede ver este seguimiento pero no cambiarlo. Pida al propietario el acceso de Colaborador.", 'say.saveFail': "No se pudo guardar. Revise la conexión y haga el cambio otra vez.", 'say.needFaces': "Toque primero las caritas de la hoja, para tener con qué armar las cinco.", 'say.fewRated': "Solo {n} momentos calificados hasta ahora. Califique al menos cinco para un conjunto completo.", 'say.deleting': "Eliminando…", 'say.deleted': "Se eliminó todo.", 'say.deleteSignedOut': "Su sesión terminó. Abra la página de nuevo para iniciar sesión y elimine otra vez.", 'say.deleteFail': "No se eliminó nada. Revise la conexión e inténtelo de nuevo.", 'say.slow': "Todavía no se puede llegar a los días guardados. Seguimos intentando…", 'say.openFail': "No se pudieron abrir los días guardados. Cierre esta página y ábrala de nuevo.", 'closed.h': "El seguimiento no se puede abrir en este momento", 'signin.h': "Inicie sesión para abrir el seguimiento", 'signin.p': "BEH4VIOR usa su cuenta TAKATAK. Solo usted puede ver las hojas de su hijo o hija.", 'signin.btn': "Iniciar sesión con TAKATAK", 'store.signedInAs': "Sesión iniciada: {name}", 'store.yourAccount': "su cuenta TAKATAK", 'store.signOut': "Cerrar sesión", 'store.unreachable': "No se pudo llegar a las hojas guardadas. Inténtelo de nuevo en un minuto.", 'consent.h': "Antes de empezar", 'consent.p1': "BEH4VIOR guarda el nombre de su hijo o hija y lo que usted anota de sus días en la escuela, para mostrarle su seguimiento. Nadie más que usted puede verlo.", 'consent.p2': "Puede descargar una copia o eliminar todo en cualquier momento, en la pestaña Días. Eliminar todo también retira su consentimiento.", 'consent.link': "Leer la política de privacidad", 'consent.check': "Soy el padre, la madre o el tutor de este niño o niña, y acepto que BEH4VIOR guarde esta información como lo describe la política de privacidad.", 'consent.btn': "Acepto, continuar", 'consent.fail': "No se pudo guardar su acuerdo. Inténtelo de nuevo.", 'consent.needed': "No se guardó nada: primero se necesita su acuerdo. Abra la página de nuevo.", 'fold.title': "Tarjeta de retos en cuatro — BEH4VIOR", 'fold.back': "← Volver al seguimiento diario", 'fold.h': "Tarjeta de retos en cuatro", 'fold.note': "Una hoja, cuatro paneles iguales, tres caritas para elegir. Se guarda solo en este dispositivo; no se envía a los servidores de BEH4VIOR ni de TAKATAK.", 'fold.offlineBrand': "BEH4VIOR — hoja imprimible sin conexión", 'fold.offlineNote': "Esta hoja sin conexión no hace ninguna solicitud de red. Escriba información solo en un dispositivo de confianza; puede que el navegador no guarde nada al abrir un archivo HTML. Imprima o guarde como PDF antes de cerrar.", 'fold.edit': "Editar la hoja", 'fold.date': "Fecha", 'fold.mode': "Metas del día", 'fold.modeFour': "4 metas - 10/30/30/30", 'fold.modeThree': "3 metas - hablar/escuchar/esperar", 'fold.name': "Nombre del niño o la niña", 'fold.namePh': "Nombre", 'fold.previous': "Resultado del día anterior, si se conoce", 'fold.previousPh': "de 100", 'fold.motivation': "Mensaje de motivación", 'fold.goalsFour': "Cuatro retos - 10 + 30 + 30 + 30 = 100 puntos", 'fold.goalsThree': "Tres retos - cada meta vale un tercio de 100 puntos", 'fold.helpFour': "Elija una carita para cada meta. La meta 1 es Sí/No (0 o 10). Las metas 2 a 4 valen 0, 15 o 30. Sin carita, no hay puntos.", 'fold.helpThree': "Elija una carita triste, seria o feliz para cada meta (0, la mitad o todos los puntos). Las tres metas cuentan igual, con 100 como máximo.", 'fold.print': "Imprimir o guardar como PDF", 'fold.clear': "Borrar la hoja guardada de este día", 'fold.preview': "Vista previa de impresión", 'fold.paper': "Hoja imprimible en cuatro", 'fold.coverName': "Mi nombre,", 'fold.coverNamed': "{name},", 'fold.coverLine': "Hoy tomo", 'fold.coverBig': "¡mejores decisiones!", 'fold.coverMsg': "Puedo ser amable, tomar buenas decisiones y trabajar en mis metas en la escuela.", 'fold.motivationH': "Mi motivación", 'fold.motivationDefault': "Puedo aprender, intentar y tomar mejores decisiones.", 'fold.legendH': "Leyenda de puntos", 'fold.previousH': "Día anterior", 'fold.notScored': "Sin calificar", 'fold.previousVal': "{n} % / 100", 'fold.traceH': "Puedo trazar mi nombre:", 'fold.traceLabel': "Práctica de trazado del nombre con puntos", 'fold.trace': "Trazar {name}", 'fold.challengesDay': "Mis retos del {day}", 'fold.daily': "día", 'fold.score': "Mi resultado:", 'fold.footer': "¡Cada mejor decisión me ayuda a aprender y a crecer!", 'fold.goal': "Meta {n}", 'fold.goalText': "Texto de la meta {n}", 'fold.scoreGoal': "Calificar la meta {n}", 'fold.pts': "{n} pts", 'fold.points': "{n} puntos", 'fold.myGoal': "Mi meta", 'fold.na': "N/A", 'fold.notYet': "Todavía no", 'fold.tried': "Lo intenté", 'fold.didIt': "Lo logré", 'fold.choiceLabel': "{face}, meta {n}, {pts} puntos", 'fold.legendHappy': "Lo logré (todos los puntos)", 'fold.legendOkThree': "Lo intenté (la mitad de los puntos)", 'fold.legendOkFour': "Lo intenté (la mitad de los puntos en las metas grandes)", 'fold.legendSad': "Sigo trabajando en ello (0 puntos)", 'fold.saved': "Guardado solo en este dispositivo.", 'fold.saveFail': "No se pudo guardar en este dispositivo. Imprima o guarde un PDF antes de cerrar.", 'fold.noStorage': "El almacenamiento del navegador no está disponible. Puede imprimir, pero es posible que los cambios no se guarden.", 'fold.confirmMode': "Cambiar el estilo de metas reemplaza las metas y las caritas de hoy. ¿Continuar?", 'fold.confirmClear': "¿Borrar la hoja de este día guardada en este navegador?", 'fold.cleared': "Este día se borró de este navegador." }
  };
  // Parts of the day on the paper sheet, and the default goal for each. Saved goals keep the words they were built with.
  var PERIODS = {
    en: { circuit: ['Morning Circuit', 'Gentle hands. I wait for my turn.'], circle: ['Circle Time', 'Quiet voice and listening ears in the circle.'], desk: ['Work at Desk', 'I try my work at my desk.'], snack: ['Snack', 'I eat my snack. My juice waits for lunch.'], physed: ['Phys. Ed', 'I follow the rules of the game in the gym.'], recessAM: ['Recess (AM)', 'When the teacher calls, I come inside.'], story: ['Story Time', 'I sit and listen to the story.'], playAM: ['Play Time (AM)', 'I listen the first time.'], lunch: ['Lunch', 'I stay at my place and eat my lunch.'], recessLunch: ['Recess (Lunch)', 'Water stays in the sink. Kind hands with friends.'], rest: ['Rest Time', 'Walking feet and a quiet voice before rest.'], rangement: ['Rangement', 'I put my things away.'], playPM: ['Play Time (PM)', 'I share and take turns.'], recessPM: ['Recess (PM)', 'I help a friend.'], dismissal: ['Dismissal', 'I walk calmly to the bus.'], special: ['Special Activity', 'I join in and listen.'] },
    fr: { circuit: ['Circuit du matin', 'Mains douces. J’attends mon tour.'], circle: ['Causerie', 'Voix douce et oreilles attentives dans le cercle.'], desk: ['Travail au pupitre', 'J’essaie mon travail à mon pupitre.'], snack: ['Collation', 'Je mange ma collation. Mon jus attend le dîner.'], physed: ['Éducation physique', 'Je suis les règles du jeu au gymnase.'], recessAM: ['Récré (matin)', 'Quand l’enseignante appelle, je rentre.'], story: ['Heure du conte', 'Je m’assois et j’écoute l’histoire.'], playAM: ['Jeux libres (matin)', 'J’écoute la première fois.'], lunch: ['Dîner', 'Je reste à ma place et je mange mon dîner.'], recessLunch: ['Récré (midi)', 'L’eau reste dans le lavabo. Mains gentilles avec les amis.'], rest: ['Repos', 'Pieds qui marchent et voix douce avant le repos.'], rangement: ['Rangement', 'Je range mes choses.'], playPM: ['Jeux libres (après-midi)', 'Je partage et j’attends mon tour.'], recessPM: ['Récré (après-midi)', 'J’aide un ami.'], dismissal: ['Départ', 'Je marche calmement jusqu’à l’autobus.'], special: ['Activité spéciale', 'Je participe et j’écoute.'] },
    es: { 'circuit': ["Circuito de la mañana", "Manos suaves. Espero mi turno."], 'circle': ["Hora del círculo", "Voz bajita y oídos atentos en el círculo."], 'desk': ["Trabajo en el pupitre", "Intento hacer mi trabajo en mi pupitre."], 'snack': ["Merienda", "Como mi merienda. Mi jugo espera hasta el almuerzo."], 'physed': ["Educación física", "Sigo las reglas del juego en el gimnasio."], 'recessAM': ["Recreo (mañana)", "Cuando la maestra llama, entro."], 'story': ["Hora del cuento", "Me siento y escucho el cuento."], 'playAM': ["Juego libre (mañana)", "Escucho a la primera."], 'lunch': ["Almuerzo", "Me quedo en mi lugar y como mi almuerzo."], 'recessLunch': ["Recreo (mediodía)", "El agua se queda en el lavabo. Manos amables con los amigos."], 'rest': ["Descanso", "Pies que caminan y voz bajita antes del descanso."], 'rangement': ["Ordenar", "Guardo mis cosas."], 'playPM': ["Juego libre (tarde)", "Comparto y espero mi turno."], 'recessPM': ["Recreo (tarde)", "Ayudo a un amigo."], 'dismissal': ["Salida", "Camino con calma hasta el autobús."], 'special': ["Actividad especial", "Participo y escucho."] }
  };
  var LANGS = ['fr', 'en', 'es'], HTML_LANG = { fr: 'fr-CA', en: 'en', es: 'es' }, LOCALE = { fr: 'fr-CA', en: 'en-CA', es: 'es-US' };
  function pick() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { saved = null; }
    if (LANGS.indexOf(saved) !== -1) return saved;
    var nav = navigator.language || '';
    return /^fr\b/i.test(nav) ? 'fr' : /^es\b/i.test(nav) ? 'es' : 'en';
  }
  var lang = pick();
  function t(key, vars) {
    var s = (S[lang] && S[lang][key]) || S.en[key] || key;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; }) : s;
  }
  function period(key) { return (PERIODS[lang] && PERIODS[lang][key]) || PERIODS.en[key] || [key, '']; }
  function apply(root) {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = t(document.documentElement.getAttribute('data-i18n-title') || 'title');
    (root || document).querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    (root || document).querySelectorAll('[data-i18n-label]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
    (root || document).querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.dataset.i18nPh)); });
  }
  function set(next) {
    if (LANGS.indexOf(next) === -1) return;
    lang = next;
    try { localStorage.setItem(KEY, next); } catch (e) { /* private mode: choice lasts for this page only */ }
    apply();
    listeners.forEach(function (f) { f(lang); });
  }
  var listeners = [];
  window.BEH4VIOR_I18N = {
    t: t, period: period, apply: apply, set: set,
    get lang() { return lang; },
    get locale() { return LOCALE[lang]; },
    langs: LANGS,
    keys: Object.keys(PERIODS.en),
    onChange: function (f) { listeners.push(f); },
    strings: S, periods: PERIODS
  };
  if (document.readyState !== 'loading') apply(); else document.addEventListener('DOMContentLoaded', function () { apply(); });
})();

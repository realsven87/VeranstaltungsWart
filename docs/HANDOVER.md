# Übergabe VeranstaltungsWart

Stand 13. Dezember 2026. Entwicklungsbasis ist Version **3.4.0** auf `feature/v3-blocks-registration` bei `b21631e`. [PR #1](https://github.com/realsven87/VeranstaltungsWart/pull/1) ist als Entwurf gegen `main` offen. [Die CI für diesen Commit](https://github.com/realsven87/VeranstaltungsWart/actions/runs/45366844550) war erfolgreich.

- Anmeldungen, Karten und Listen stehen als dynamische WordPress-Blöcke bereit. Der Anmeldeblock und der bestehende Shortcode `[event_registration]` teilen den Formularrenderer. Nur bestätigte Plätze belegen die Kapazität. Offene Anmeldungen benötigen gegebenenfalls eine Freigabe. Die Platzvergabe berücksichtigt die gesamte Gruppe.
- Version 3.2.0 ergänzt Zusatzfragen pro Person oder Anmeldung und speichert Antworten mit den damaligen Beschriftungen. Version 3.3.0 führt [Direktlink-Sichtbarkeit](VISIBILITY.md) ein. Version 3.4.0 führt die [konfigurierbare Löschfrist](RETENTION.md) ab Veranstaltungsende ein, standardmäßig 90 Tage und auch für Bestandsdaten.
- Die Folgeänderung hebt die Ausbuchung im Formular hervor. Bei einer zu großen Gruppe erscheinen Hinweis und Wartelistenbutton direkt nach Änderung der Begleitpersonenzahl. Die verbindliche Entscheidung trifft der Server mit aktuellen Daten unter der Veranstaltungssperre.
- Für Release und Staging gilt die [WordPress.org-Anleitung](WORDPRESS-ORG.md). Sie beschreibt das ZIP zum vorgesehenen Commit, den Test der Aufbewahrung mit synthetischen Daten und die Prüfung der tatsächlichen Mailzustellung auf Staging.

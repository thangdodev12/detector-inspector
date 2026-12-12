Feature: Plot a numeric column from a Wikipedia table
  As someone reading a Wikipedia article
  I want to turn the numbers in one of its tables into a graph
  So that I can see the trend at a glance

  Background:
    Given the Wikipedia page "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" contains the saved article "womens_high_jump.html"

  Scenario: Plot the first numeric column of the first table by default
    When I run wikiplot for "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" saving to "chart.png"
    Then the program succeeds
    And "chart.png" is a PNG image
    And the output reports 39 values from column "Mark" of table 1

  Scenario: Choose another table on the page
    When I run wikiplot for "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" saving to "outdoor.png" with options "--table 2"
    Then the program succeeds
    And the output reports 57 values from column "Mark" of table 2

  Scenario: Reject a page that is not on Wikipedia
    When I run wikiplot for "https://example.com/some-page" saving to "chart.png"
    Then the program fails with a message containing "Wikipedia"
    And no file "chart.png" is created

  Scenario: Explain when the page has no tables
    Given the Wikipedia page "https://en.wikipedia.org/wiki/Empty" contains "<html><body><p>Just prose.</p></body></html>"
    When I run wikiplot for "https://en.wikipedia.org/wiki/Empty" saving to "chart.png"
    Then the program fails with a message containing "No tables"
    And no file "chart.png" is created

  Scenario: Explain when no table has a numeric column
    Given the Wikipedia page "https://en.wikipedia.org/wiki/Names" contains "<table class='wikitable'><tr><th>Name</th></tr><tr><td>Ann</td></tr><tr><td>Bob</td></tr></table>"
    When I run wikiplot for "https://en.wikipedia.org/wiki/Names" saving to "chart.png"
    Then the program fails with a message containing "numeric column"
    And no file "chart.png" is created

  Scenario: Ask for a table that does not exist
    When I run wikiplot for "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" saving to "chart.png" with options "--table 5"
    Then the program fails with a message containing "table 5"
